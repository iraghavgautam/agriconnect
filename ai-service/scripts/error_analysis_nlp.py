import os
import sys
import json
import joblib
import numpy as np

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE_DIR)

from training.train_nlp_model import sent_to_features

MODEL_PATH = os.path.join(BASE_DIR, "app", "models", "nlp_ner_model.joblib")
TEST_PATH = os.path.join(BASE_DIR, "data", "nlp", "test.jsonl")
OUT_PATH = os.path.join(BASE_DIR, "data", "nlp", "error_analysis.json")

UNIT_LOC_WORDS = {
    "kg", "kgs", "kilo", "kilograms", "quintal", "quintals", "ton", "tons", "tonne", "tonnes",
    "bori", "bag", "bags", "mandi", "godam", "khet", "nashik", "karnal", "shimla", "indore", "farm",
}
NUM_PRICE_WORDS = {"rs", "rupees", "rupaye", "rate", "price", "keemat", "bhav", "daam", "per"}


def categorize_fp(token: str, gold_label: str, pred_label: str) -> str:
    tl = token.lower().strip(".,!?")
    if tl in UNIT_LOC_WORDS:
        return "units_or_locations_tagged_as_crop"
    if tl in NUM_PRICE_WORDS or tl.isdigit():
        return "numbers_or_price_words_tagged_as_crop"
    if pred_label == "I-CROP" or gold_label in ("B-CROP", "I-CROP"):
        return "partial_or_boundary_crop_spans"
    return "verbs_adjectives_or_common_words_tagged_as_crop"


def run_error_analysis():
    payload = joblib.load(MODEL_PATH)
    vec = payload["vectorizer"]
    clf = payload["classifier"]
    classes = list(clf.classes_)

    items = [json.loads(l) for l in open(TEST_PATH, "r", encoding="utf-8") if l.strip()]

    categories = {
        "units_or_locations_tagged_as_crop": [],
        "numbers_or_price_words_tagged_as_crop": [],
        "verbs_adjectives_or_common_words_tagged_as_crop": [],
        "partial_or_boundary_crop_spans": [],
    }
    total_fp = 0

    for item in items:
        tokens = item["tokens"]
        gold = item["labels"]
        X = vec.transform(sent_to_features(tokens))
        proba = clf.predict_proba(X)
        preds = [classes[int(np.argmax(p))] for p in proba]

        for idx, (tok, g_lbl, p_lbl) in enumerate(zip(tokens, gold, preds)):
            if p_lbl in ("B-CROP", "I-CROP") and g_lbl not in ("B-CROP", "I-CROP"):
                total_fp += 1
                cat = categorize_fp(tok, g_lbl, p_lbl)
                categories[cat].append({
                    "sentence": item["text"],
                    "tokenIndex": idx,
                    "predictedSpan": tok,
                    "predictedLabel": p_lbl,
                    "goldLabel": g_lbl,
                })

    summary = {
        "totalFalsePositiveCropTokens": total_fp,
        "categories": {
            cat: {
                "count": len(exs),
                "examples": exs[:10],
            }
            for cat, exs in categories.items()
        },
        "nextSteps": [
            "Replace flat token LogisticRegression with a sequence-aware CRF (sklearn-crfsuite) so transition probabilities penalize O -> B-CROP on non-crop adjectives/nouns.",
            "Add gazetteer/lexicon negative features (is_common_verb, is_adjective, is_location) rather than relying heavily on word.pos_ratio and prev/next word position.",
            "Increase template diversity in training (more varied pre-crop adjectives and post-quantity phrases) so the model does not equate 'word after unit' with CROP.",
        ],
    }

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    print("================ AGRINLP CROP FP ERROR ANALYSIS ================")
    print(f"Total False-Positive CROP tokens on held-out: {total_fp}")
    for cat, data in summary["categories"].items():
        print(f"  {cat:48s}: {data['count']}")
    print("Next steps:")
    for i, step in enumerate(summary["nextSteps"], 1):
        print(f"  {i}. {step}")
    print(f"Saved to {OUT_PATH}")
    return summary


if __name__ == "__main__":
    run_error_analysis()
