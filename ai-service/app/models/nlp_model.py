import os
import re
import logging
import joblib
import numpy as np

logger = logging.getLogger("AgriNLP")
MODEL_PATH = os.path.join(os.path.dirname(__file__), "nlp_ner_model.joblib")

WORD_TO_NUM = {
    "ek": 1, "one": 1, "two": 2, "do": 2, "three": 3, "teen": 3,
    "four": 4, "char": 4, "five": 5, "paanch": 5, "six": 6, "chhe": 6,
    "seven": 7, "saat": 7, "eight": 8, "aath": 8, "nine": 9, "nau": 9,
    "ten": 10, "das": 10, "twenty": 20, "bees": 20, "twentyfive": 25, "pachees": 25,
    "thirty": 30, "tees": 30, "forty": 40, "chalis": 40, "fifty": 50, "pachaas": 50,
    "hundred": 100, "sau": 100, "thousand": 1000, "hazaar": 1000,
}

HINDI_CROP_MAP = {
    "tamatar": "Tomatoes", "tomato": "Tomatoes", "tomatoes": "Tomatoes",
    "aaloo": "Potatoes", "aloo": "Potatoes", "potato": "Potatoes", "potatoes": "Potatoes", "baby potatoes": "Potatoes",
    "pyaaz": "Onions", "pyaz": "Onions", "onion": "Onions", "onions": "Onions", "red onions": "Onions",
    "gehu": "Wheat", "wheat": "Wheat", "desi wheat": "Wheat",
    "chawal": "Rice", "rice": "Rice", "basmati rice": "Rice",
    "makka": "Corn", "corn": "Corn",
    "soybean": "Soybean", "sarson": "Mustard", "mustard": "Mustard",
    "lehsun": "Garlic", "garlic": "Garlic", "adrak": "Ginger", "ginger": "Ginger",
    "mirchi": "Chilli", "chilli": "Chilli", "green chilli": "Chilli", "cotton": "Cotton",
}


def _words_to_number_str(raw: str) -> str:
    s = raw.strip().lower()
    if re.fullmatch(r"\d+(?:\.\d+)?", s):
        return s
    tokens = s.split()
    total = 0
    current = 0
    found = False
    for tok in tokens:
        if tok.isdigit():
            current += int(tok)
            found = True
        elif tok in WORD_TO_NUM:
            val = WORD_TO_NUM[tok]
            found = True
            if val in (100, 1000):
                current = max(current, 1) * val
                if val == 1000:
                    total += current
                    current = 0
            else:
                current += val
    if found:
        return str(total + current)
    return raw.strip()


def _normalize_unit(raw_unit: str) -> str:
    u = raw_unit.strip().lower()
    if u.startswith("ton"):
        return "tons"
    if u.startswith("quint"):
        return "quintals"
    if u.startswith("bag") or u.startswith("bori"):
        return "bags"
    return "kg"


class AgriNLPTokenClassifier:
    def __init__(self, model_path: str = MODEL_PATH):
        self.model_path = model_path
        self.payload = None
        self.load_model()

    def load_model(self):
        if not os.path.exists(self.model_path):
            from training.train_nlp_model import train_nlp_model
            print("[AgriNLP] Model not found. Training now...")
            self.payload = train_nlp_model()
        else:
            self.payload = joblib.load(self.model_path)
            print("[AgriNLP] Loaded Sequence Token Classifier (BIO NER).")

    def _word_to_features(self, tokens: list[str], i: int) -> dict:
        word = tokens[i]
        n_tokens = len(tokens)
        features = {
            "bias": 1.0,
            "word.lower": word.lower(),
            "word.len": len(word),
            "word.isdigit": word.isdigit(),
            "word.istitle": word.istitle(),
            "word.isupper": word.isupper(),
            "word.pos_ratio": round(i / max(n_tokens - 1, 1), 2),
            "prefix2": word[:2].lower(),
            "prefix3": word[:3].lower(),
            "suffix2": word[-2:].lower(),
            "suffix3": word[-3:].lower(),
        }
        if i > 0:
            prev_word = tokens[i - 1]
            features.update({
                "prev_word.lower": prev_word.lower(),
                "prev_word.isdigit": prev_word.isdigit(),
                "prev_word.istitle": prev_word.istitle(),
            })
        else:
            features["BOS"] = True

        if i < n_tokens - 1:
            next_word = tokens[i + 1]
            features.update({
                "next_word.lower": next_word.lower(),
                "next_word.isdigit": next_word.isdigit(),
                "next_word.istitle": next_word.istitle(),
            })
        else:
            features["EOS"] = True

        return features

    def analyze(self, text: str) -> dict:
        tokens = text.strip().split()
        if not tokens:
            return {
                "cropName": "",
                "quantity": "",
                "unit": "kg",
                "askingPrice": "",
                "confidence": 0.0,
                "usedFallback": False,
                "fallbackFields": [],
                "tokens": [],
                "labels": [],
            }

        vectorizer = self.payload["vectorizer"]
        clf = self.payload["classifier"]

        features = [self._word_to_features(tokens, i) for i in range(len(tokens))]
        X = vectorizer.transform(features)

        proba = clf.predict_proba(X)
        classes = list(clf.classes_)
        labels = [classes[int(np.argmax(p))] for p in proba]
        token_confs = [float(np.max(p)) for p in proba]

        crop_tokens = [tok for tok, lbl in zip(tokens, labels) if lbl in ("B-CROP", "I-CROP")]
        quantity_tokens = [tok for tok, lbl in zip(tokens, labels) if lbl in ("B-QUANTITY", "I-QUANTITY")]
        unit_tokens = [tok for tok, lbl in zip(tokens, labels) if lbl in ("B-UNIT", "I-UNIT")]
        price_tokens = [tok for tok, lbl in zip(tokens, labels) if lbl in ("B-PRICE", "I-PRICE")]

        raw_crop = " ".join(crop_tokens).lower()
        crop_name = HINDI_CROP_MAP.get(raw_crop, " ".join(crop_tokens).title())
        quantity = _words_to_number_str(" ".join(quantity_tokens)) if quantity_tokens else ""
        unit = _normalize_unit(" ".join(unit_tokens)) if unit_tokens else "kg"
        asking_price = _words_to_number_str(" ".join(price_tokens)) if price_tokens else ""

        fallback_fields = []

        # Regex fallbacks (logged explicitly)
        if not crop_name:
            lower_text = text.lower()
            for k, v in HINDI_CROP_MAP.items():
                if re.search(rf"\b{re.escape(k)}\b", lower_text):
                    crop_name = v
                    fallback_fields.append("cropName")
                    break

        if not quantity:
            m = re.search(r"\b(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilo|kilogram|ton|tons|tonne|quintal|quintals|bori|bag|bags)\b", text, re.IGNORECASE)
            if m:
                quantity = m.group(1)
                fallback_fields.append("quantity")
            else:
                m2 = re.search(r"\b(\d+)\b", text)
                if m2:
                    quantity = m2.group(1)
                    fallback_fields.append("quantity")

        if not unit_tokens:
            um = re.search(r"\b(kg|kgs|kilo|kilograms|ton|tons|tonne|quintal|quintals|bori|bag|bags)\b", text, re.IGNORECASE)
            if um:
                unit = _normalize_unit(um.group(1))
                fallback_fields.append("unit")

        if not asking_price:
            p_match = re.search(r"(?:rs\.?|rupees?|rupaye|rate|price|bhav|daam|at|for)\s*(\d+(?:\.\d+)?)", text, re.IGNORECASE)
            if not p_match:
                p_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:rs\.?|rupees?|rupaye)", text, re.IGNORECASE)
            if p_match and p_match.group(1) != quantity:
                asking_price = p_match.group(1)
                fallback_fields.append("askingPrice")

        if fallback_fields:
            logger.warning(f"[AgriNLP Fallback] Used regex fallback for fields={fallback_fields} on text='{text[:80]}'")

        # Align per-kg vs per-quintal / per-ton price if mismatch is explicit
        lower_text = text.lower()
        if asking_price and asking_price.replace(".", "", 1).isdigit():
            price_val = float(asking_price)
            if unit == "quintals" and re.search(r"(?:per|/|rupaye|rs)\s*(?:kg|kilo)\b", lower_text) and price_val < 300:
                asking_price = str(round(price_val * 100, 1)).rstrip("0").rstrip(".")
            elif unit == "tons" and re.search(r"(?:per|/|rupaye|rs)\s*(?:kg|kilo)\b", lower_text) and price_val < 300:
                asking_price = str(round(price_val * 1000, 1)).rstrip("0").rstrip(".")
            elif unit == "kg" and re.search(r"(?:per|/|rupaye|rs)\s*(?:quintal)\b", lower_text) and price_val >= 500:
                asking_price = str(round(price_val / 100.0, 2)).rstrip("0").rstrip(".")

        recognized_count = sum(1 for v in [crop_name, quantity, asking_price] if v)
        if recognized_count == 3:
            avg_conf = float(np.mean(token_confs)) * 100.0 if token_confs else 92.0
        elif recognized_count == 2:
            avg_conf = 74.0
        elif recognized_count == 1:
            avg_conf = 50.0
        else:
            avg_conf = 0.0

        return {
            "cropName": crop_name,
            "quantity": quantity,
            "unit": unit,
            "askingPrice": asking_price,
            "confidence": round(avg_conf, 1),
            "usedFallback": len(fallback_fields) > 0,
            "fallbackFields": fallback_fields,
            "tokens": tokens,
            "labels": labels,
            "modelArchitecture": "AgriNLP Sequence Token Classifier (DictVectorizer + MaxEnt LogisticRegression)",
        }
