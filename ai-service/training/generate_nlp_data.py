import os
import json
import random
from difflib import SequenceMatcher
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE_DIR)

from scripts.audit_nlp_leakage import normalize_to_template, jaccard

CROPS_EN = ["Tomatoes", "Potatoes", "Onions", "Wheat", "Rice", "Corn", "Soybean", "Mustard", "Garlic", "Ginger", "Chilli", "Cotton"]
CROPS_MULTI = ["Basmati Rice", "Red Onions", "Baby Potatoes", "Desi Wheat", "Green Chilli"]
CROPS_HI = ["tamatar", "aaloo", "pyaaz", "gehu", "chawal", "makka", "sarson", "lehsun", "adrak", "mirchi"]
ALL_CROPS = CROPS_EN + CROPS_MULTI + CROPS_HI

UNITS = ["kg", "kgs", "kilo", "kilograms", "ton", "tons", "tonne", "quintal", "quintals", "bori", "bag", "bags"]

NUMBER_WORDS = [
    ("50", "fifty"), ("100", "hundred"), ("200", "two hundred"), ("500", "five hundred"),
    ("5", "paanch"), ("10", "das"), ("20", "bees"), ("25", "pachees"),
    ("50", "pachaas"), ("100", "ek sau"), ("1000", "ek hazaar"),
]

FILLERS = ["uh", "haan bhai", "arre", "dekho", "sir ji", "please", "actually", "listen", ""]

TRAIN_TEMPLATES = [
    ("I have {qty} {unit} fresh {crop} for {price} rupees", False),
    ("selling {qty} {unit} of {crop} at rate of {price} rs per {punit}", False),
    ("list {qty} {unit} {crop} price is {price}", False),
    ("we have {qty} {unit} {crop} ready to sell for {price} rupees", False),
    ("want to sell {qty} {unit} high quality {crop} at {price} per {punit}", False),
    ("{qty} {unit} of {crop} available at {price} rupees", False),
    ("please list my harvest of {qty} {unit} {crop} for {price}", False),
    ("I want to quote {price} rupees for {qty} {unit} {crop}", False),
    ("rate of {crop} is {price} rs for {qty} {unit}", False),
    ("fresh organic {crop} {qty} {unit} at {price} rs", False),
    ("mere paas {qty} {unit} {crop} hai {price} rupaye {punit} ke hisab se", False),
    ("bhai {qty} {unit} taza {crop} bechna hai bhav {price} rs", False),
    ("namaste {qty} {unit} {crop} rate {price} rupaye per {punit}", False),
    ("kisan mandi {crop} {qty} {unit} daam {price} rs", False),
    ("aaj {qty} {unit} {crop} nikala hai {price} rupaye mein", False),
    ("I have {qty} {unit} {crop} ready for pickup", True),
    ("mere paas {qty} {unit} {crop} hai mandi ke liye", True),
]

# Completely disjoint held-out templates (never seen in train)
HELDOUT_TEMPLATES = [
    ("dispatching {qty} {unit} graded {crop} expecting {price} rupees", False),
    ("farm gate lot of {crop} weighing {qty} {unit} quoted {price} rs", False),
    ("total stock {qty} {unit} {crop} minimum {price} per {punit}", False),
    ("khet se seedha {crop} {qty} {unit} milega {price} rupaye {punit}", False),
    ("hamare godam mein {qty} {unit} {crop} rakha hai {price} rs lagao", False),
    ("mandi vyapari ke liye {crop} {qty} {unit} keemat {price} rupaye", False),
    ("looking for buyer of {qty} {unit} {crop} around {price} rs", False),
    ("only {qty} {unit} {crop} left in storage no fixed price", True),
    ("stock ready {crop} {qty} {unit} call for rate", True),
]


def _tag_sentence(tokens, crop_tokens, qty_tokens, unit_str, price_tokens):
    labels = []
    i = 0
    while i < len(tokens):
        if crop_tokens and i + len(crop_tokens) <= len(tokens):
            if [t.lower() for t in tokens[i:i + len(crop_tokens)]] == [c.lower() for c in crop_tokens]:
                labels.append("B-CROP")
                labels.extend(["I-CROP"] * (len(crop_tokens) - 1))
                i += len(crop_tokens)
                continue
        if qty_tokens and i + len(qty_tokens) <= len(tokens):
            if [t.lower() for t in tokens[i:i + len(qty_tokens)]] == [q.lower() for q in qty_tokens]:
                labels.append("B-QUANTITY")
                labels.extend(["I-QUANTITY"] * (len(qty_tokens) - 1))
                i += len(qty_tokens)
                continue
        if unit_str and tokens[i].lower() == unit_str.lower() and "B-UNIT" not in labels:
            labels.append("B-UNIT")
            i += 1
            continue
        if price_tokens and i + len(price_tokens) <= len(tokens):
            if [t.lower() for t in tokens[i:i + len(price_tokens)]] == [p.lower() for p in price_tokens]:
                labels.append("B-PRICE")
                labels.extend(["I-PRICE"] * (len(price_tokens) - 1))
                i += len(price_tokens)
                continue
        labels.append("O")
        i += 1
    return labels


def _render_from_pool(rng: random.Random, pool):
    template, is_partial = rng.choice(pool)
    crop = rng.choice(ALL_CROPS)
    if rng.random() < 0.25:
        _, qty = rng.choice(NUMBER_WORDS)
    else:
        qty = str(rng.choice([5, 10, 25, 50, 100, 200, 350, 500, 750, 1000, 1500, 2500, 5000]))
    unit = rng.choice(UNITS)
    punit = rng.choice(["kg", "quintal", "ton", unit])
    if rng.random() < 0.18:
        _, price = rng.choice([nw for nw in NUMBER_WORDS if nw[0] in ("20", "25", "50", "100")])
    else:
        price = str(rng.choice([12, 15, 18, 22, 25, 28, 30, 32, 35, 40, 45, 50, 60, 75, 90, 120, 2200, 2500]))
    if price == qty:
        price = str(int(price) + 7) if price.isdigit() else "35"

    sentence = template.format(crop=crop, qty=qty, unit=unit, price=price, punit=punit)
    filler = rng.choice(FILLERS)
    if filler and rng.random() < 0.30:
        sentence = f"{filler} {sentence}"
    if rng.random() < 0.20:
        sentence = sentence.lower()

    tokens = sentence.split()
    labels = _tag_sentence(tokens, crop.split(), qty.split(), unit, [] if is_partial else price.split())
    return {
        "text": sentence,
        "tokens": tokens,
        "labels": labels,
        "entities": {"crop": crop, "quantity": qty, "unit": unit, "price": "" if is_partial else price},
    }


def generate_nlp_datasets():
    rng = random.Random(42)
    nlp_dir = os.path.join(BASE_DIR, "data", "nlp")
    os.makedirs(nlp_dir, exist_ok=True)

    train_data = [_render_from_pool(rng, TRAIN_TEMPLATES) for _ in range(2200)]
    train_templates = set(normalize_to_template(x["text"]) for x in train_data)
    train_texts = [x["text"].lower().strip() for x in train_data]
    train_text_set = set(train_texts)
    train_tok_sets = [set(t.split()) for t in train_texts]

    # Generate held-out candidates from DISJOINT templates and filter exact/near-duplicates
    test_data = []
    attempts = 0
    while len(test_data) < 300 and attempts < 2000:
        attempts += 1
        cand = _render_from_pool(rng, HELDOUT_TEMPLATES)
        tmpl = normalize_to_template(cand["text"])
        if tmpl in train_templates:
            continue
        ct = cand["text"].lower().strip()
        if ct in train_text_set:
            continue
        ct_set = set(ct.split())
        if any(
            jaccard(ct_set, ts) > 0.8
            or (min(len(ct), len(tt)) / max(len(ct), len(tt), 1) > 0.9 and jaccard(ct_set, ts) > 0.5 and SequenceMatcher(None, ct, tt).ratio() > 0.9)
            for tt, ts in zip(train_texts, train_tok_sets)
        ):
            continue
        test_data.append(cand)

    with open(os.path.join(nlp_dir, "train.jsonl"), "w", encoding="utf-8") as f:
        for item in train_data:
            f.write(json.dumps(item) + "\n")
    with open(os.path.join(nlp_dir, "test.jsonl"), "w", encoding="utf-8") as f:
        for item in test_data:
            f.write(json.dumps(item) + "\n")

    print(f"[NLP Data] Created {len(train_data)} train sentences and {len(test_data)} template-disjoint held-out sentences")


if __name__ == "__main__":
    generate_nlp_datasets()
