import os
import re
import json
from difflib import SequenceMatcher

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NLP_DIR = os.path.join(BASE_DIR, "data", "nlp")

MULTI_CROPS = ["basmati rice", "red onions", "baby potatoes", "desi wheat", "green chilli"]
SINGLE_CROPS = [
    "tomatoes", "tomato", "potatoes", "potato", "onions", "onion", "wheat", "rice",
    "corn", "soybean", "mustard", "garlic", "ginger", "chilli", "cotton",
    "tamatar", "aaloo", "aloo", "pyaaz", "pyaz", "gehu", "chawal", "makka",
    "sarson", "lehsun", "adrak", "mirchi",
]
MULTI_NUM_WORDS = ["five hundred", "two hundred", "ek sau", "ek hazaar", "twenty five"]
SINGLE_NUM_WORDS = [
    "fifty", "hundred", "thousand", "paanch", "das", "bees", "pachees", "pachaas",
    "tees", "chalis", "ek", "do", "teen", "char", "sau", "hazaar",
]
UNITS = [
    "kilograms", "kilogram", "kgs", "kg", "kilo", "quintals", "quintal",
    "tonnes", "tonne", "tons", "ton", "bori", "bags", "bag",
]
DISTRICTS = ["nashik", "karnal", "shimla", "indore", "delhi", "pune", "jaipur", "mumbai", "bhopal"]


def normalize_to_template(text: str) -> str:
    s = text.lower()
    s = re.sub(r"[^\w\s]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()

    for mc in MULTI_CROPS:
        s = re.sub(rf"\b{re.escape(mc)}\b", "<CROP>", s)
    for sc in SINGLE_CROPS:
        s = re.sub(rf"\b{re.escape(sc)}\b", "<CROP>", s)

    for mn in MULTI_NUM_WORDS:
        s = re.sub(rf"\b{re.escape(mn)}\b", "<NUM>", s)
    for sn in SINGLE_NUM_WORDS:
        s = re.sub(rf"\b{re.escape(sn)}\b", "<NUM>", s)
    s = re.sub(r"\b\d+(?:\.\d+)?\b", "<NUM>", s)

    for u in UNITS:
        s = re.sub(rf"\b{re.escape(u)}\b", "<UNIT>", s)
    for d in DISTRICTS:
        s = re.sub(rf"\b{re.escape(d)}\b", "<LOC>", s)

    s = re.sub(r"\s+", " ", s).strip()
    return s


def load_jsonl(path: str):
    if not os.path.exists(path):
        return []
    with open(path, "r", encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


def jaccard(a_tokens: set, b_tokens: set) -> float:
    if not a_tokens and not b_tokens:
        return 1.0
    if not a_tokens or not b_tokens:
        return 0.0
    return len(a_tokens & b_tokens) / len(a_tokens | b_tokens)


def audit_split_pair(train_items, eval_items, eval_name: str):
    train_texts = [x["text"].lower().strip() for x in train_items]
    train_text_set = set(train_texts)
    train_templates = [normalize_to_template(x["text"]) for x in train_items]
    train_template_set = set(train_templates)
    train_tok_sets = [set(t.split()) for t in train_texts]

    eval_templates = [normalize_to_template(x["text"]) for x in eval_items]
    template_overlap_count = sum(1 for t in eval_templates if t in train_template_set)
    exact_dup_count = sum(1 for x in eval_items if x["text"].lower().strip() in train_text_set)

    near_dup_count = 0
    for x in eval_items:
        et = x["text"].lower().strip()
        et_set = set(et.split())
        is_near = False
        for tt, tt_set in zip(train_texts, train_tok_sets):
            j = jaccard(et_set, tt_set)
            if j > 0.8:
                is_near = True
                break
            if min(len(et), len(tt)) / max(len(et), len(tt), 1) > 0.9 and j > 0.5 and SequenceMatcher(None, et, tt).ratio() > 0.9:
                is_near = True
                break
        if is_near:
            near_dup_count += 1

    n = max(len(eval_items), 1)
    return {
        "splitName": eval_name,
        "totalSentences": len(eval_items),
        "uniqueTemplates": len(set(eval_templates)),
        "templateOverlapWithTrainCount": template_overlap_count,
        "templateOverlapWithTrainPct": round(template_overlap_count / n * 100.0, 2),
        "exactDuplicatesWithTrain": exact_dup_count,
        "nearDuplicatesWithTrain": near_dup_count,
    }


def run_audit():
    train_items = load_jsonl(os.path.join(NLP_DIR, "train.jsonl"))
    test_items = load_jsonl(os.path.join(NLP_DIR, "test.jsonl"))
    hard_items = load_jsonl(os.path.join(NLP_DIR, "test_hard.jsonl"))
    real_items = load_jsonl(os.path.join(NLP_DIR, "test_real.jsonl"))

    train_templates = set(normalize_to_template(x["text"]) for x in train_items)
    report = {
        "trainSentences": len(train_items),
        "uniqueTemplatesInTrain": len(train_templates),
        "heldOut": audit_split_pair(train_items, test_items, "test.jsonl"),
        "testHard": audit_split_pair(train_items, hard_items, "test_hard.jsonl"),
    }
    if real_items:
        report["testReal"] = audit_split_pair(train_items, real_items, "test_real.jsonl")

    out_path = os.path.join(NLP_DIR, "leakage_audit.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    print("================ AGRINLP LEAKAGE AUDIT ================")
    print(f"Train sentences: {report['trainSentences']} | Unique templates: {report['uniqueTemplatesInTrain']}")
    for k in ["heldOut", "testHard", "testReal"]:
        if k in report:
            s = report[k]
            print(
                f"{s['splitName']:16s} | n={s['totalSentences']:4d} | uniq_tmpl={s['uniqueTemplates']:3d} | "
                f"tmpl_overlap={s['templateOverlapWithTrainPct']:6.2f}% | exact_dup={s['exactDuplicatesWithTrain']:3d} | near_dup={s['nearDuplicatesWithTrain']:3d}"
            )
    print(f"Saved audit to {out_path}")
    return report


if __name__ == "__main__":
    run_audit()
