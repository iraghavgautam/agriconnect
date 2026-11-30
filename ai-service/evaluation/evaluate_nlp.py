import os
import sys
import json
import hashlib
import datetime
import joblib
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.metrics import classification_report, confusion_matrix, precision_recall_fscore_support
from sklearn.model_selection import KFold
from sklearn.feature_extraction import DictVectorizer
from sklearn.linear_model import LogisticRegression
from seqeval.metrics import f1_score as seqeval_f1, classification_report as seqeval_report

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE_DIR)

from training.train_nlp_model import sent_to_features

REPORTS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "reports")
MODEL_PATH = os.path.join(BASE_DIR, "app", "models", "nlp_ner_model.joblib")


def _load_jsonl(path: str):
    items = []
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            if line.strip():
                items.append(json.loads(line))
    return items


def _eval_sentences(items, vectorizer, clf):
    y_true_seq, y_pred_seq = [], []
    y_true_tok, y_pred_tok = [], []
    confs = []
    classes = list(clf.classes_)

    for item in items:
        tokens = item["tokens"]
        labels = item["labels"]
        feats = sent_to_features(tokens)
        X = vectorizer.transform(feats)
        proba = clf.predict_proba(X)
        preds = [classes[int(np.argmax(p))] for p in proba]
        confs.extend([float(np.max(p)) for p in proba])

        y_true_seq.append(labels)
        y_pred_seq.append(preds)
        y_true_tok.extend(labels)
        y_pred_tok.extend(preds)

    return y_true_seq, y_pred_seq, y_true_tok, y_pred_tok, confs


def evaluate_nlp():
    os.makedirs(REPORTS_DIR, exist_ok=True)
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(f"NLP model not found at {MODEL_PATH}")

    with open(MODEL_PATH, "rb") as mf:
        model_sha256 = hashlib.sha256(mf.read()).hexdigest()
    model_mtime = datetime.datetime.fromtimestamp(os.path.getmtime(MODEL_PATH)).isoformat()
    payload = joblib.load(MODEL_PATH)
    vectorizer = payload["vectorizer"]
    clf = payload["classifier"]
    train_meta = payload.get("trainingMetadata", {})

    train_path = os.path.join(BASE_DIR, "data", "nlp", "train.jsonl")
    test_path = os.path.join(BASE_DIR, "data", "nlp", "test.jsonl")
    hard_test_path = os.path.join(BASE_DIR, "data", "nlp", "test_hard.jsonl")
    ai_real_test_path = os.path.join(BASE_DIR, "data", "nlp", "test_real_ai_written.jsonl")
    human_real_test_path = os.path.join(BASE_DIR, "data", "nlp", "test_real_human.jsonl")

    train_items = _load_jsonl(train_path)
    test_items = _load_jsonl(test_path)

    y_true_seq, y_pred_seq, y_true_tok, y_pred_tok, confs = _eval_sentences(test_items, vectorizer, clf)

    all_labels = sorted(list(set(y_true_tok) | set(y_pred_tok)))
    _, _, tok_wt_f1, _ = precision_recall_fscore_support(y_true_tok, y_pred_tok, average="weighted", zero_division=0)
    tok_report = classification_report(y_true_tok, y_pred_tok, output_dict=True, zero_division=0)
    entity_f1 = float(seqeval_f1(y_true_seq, y_pred_seq, zero_division=0))
    entity_report = seqeval_report(y_true_seq, y_pred_seq, output_dict=True, zero_division=0)

    # Confusion Matrix PNG
    cm = confusion_matrix(y_true_tok, y_pred_tok, labels=all_labels)
    cm_png = os.path.join(REPORTS_DIR, "nlp_confusion_matrix.png")
    plt.figure(figsize=(8, 6))
    sns.heatmap(cm, annot=True, fmt="d", cmap="Blues", xticklabels=all_labels, yticklabels=all_labels)
    plt.title("AgriNLP Token-Level BIO Confusion Matrix (Template-Disjoint)")
    plt.ylabel("Actual BIO Tag")
    plt.xlabel("Predicted BIO Tag")
    plt.tight_layout()
    plt.savefig(cm_png, dpi=150)
    plt.close()

    def _eval_extra(path):
        if not os.path.exists(path):
            return None
        items = _load_jsonl(path)
        tseq, pseq, ttok, ptok, e_confs = _eval_sentences(items, vectorizer, clf)
        _, _, t_f1, _ = precision_recall_fscore_support(ttok, ptok, average="weighted", zero_division=0)
        e_f1 = float(seqeval_f1(tseq, pseq, zero_division=0))
        return {
            "sentences": len(items),
            "tokens": len(ttok),
            "tokenWeightedF1": round(float(t_f1), 4),
            "entityExactMatchF1": round(e_f1, 4),
            "avgConfidence": round(float(np.mean(e_confs) * 100.0), 2),
            "entityReport": seqeval_report(tseq, pseq, output_dict=True, zero_division=0),
        }

    hard_results = _eval_extra(hard_test_path)
    ai_real_results = _eval_extra(ai_real_test_path)
    if ai_real_results is not None:
        ai_real_results["label"] = "AI-written, messy Hinglish/ASR-style; NOT human-collected; likely optimistic"

    human_items = _load_jsonl(human_real_test_path) if os.path.exists(human_real_test_path) else []
    if len(human_items) >= 10:
        human_real_results = _eval_extra(human_real_test_path)
        human_real_results["label"] = "human-written eval"
    else:
        human_real_results = {
            "label": "human-written eval",
            "status": "not evaluated",
            "sentences": len(human_items),
            "note": "Requires >= 10 sentences in test_real_human.jsonl",
        }

    # 5-Fold Cross-Validation at sentence level
    kf = KFold(n_splits=5, shuffle=True, random_state=42)
    cv_tok_f1s, cv_ent_f1s = [], []
    for tr_idx, va_idx in kf.split(train_items):
        X_tr_d, y_tr_d = [], []
        for idx in tr_idx:
            item = train_items[idx]
            X_tr_d.extend(sent_to_features(item["tokens"]))
            y_tr_d.extend(item["labels"])
        vec_cv = DictVectorizer(sparse=True)
        X_tr_cv = vec_cv.fit_transform(X_tr_d)
        clf_cv = LogisticRegression(C=2.0, solver="lbfgs", max_iter=1000, random_state=42)
        clf_cv.fit(X_tr_cv, y_tr_d)

        va_items = [train_items[idx] for idx in va_idx]
        t_seq, p_seq, t_tok, p_tok, _ = _eval_sentences(va_items, vec_cv, clf_cv)
        cv_tok_f1s.append(float(precision_recall_fscore_support(t_tok, p_tok, average="weighted", zero_division=0)[2]))
        cv_ent_f1s.append(float(seqeval_f1(t_seq, p_seq, zero_division=0)))

    results = {
        "modelProvenance": {
            "modelPath": os.path.abspath(MODEL_PATH),
            "lastModifiedTimestamp": model_mtime,
            "sha256": model_sha256,
            "trainingSetSize": train_meta.get("trainSentences", len(train_items)),
            "trainingTokens": train_meta.get("trainTokens"),
            "trainingStartTime": train_meta.get("trainingStartTime"),
            "trainingEndTime": train_meta.get("trainingEndTime"),
        },
        "testSentences": len(test_items),
        "testTokens": len(y_true_tok),
        "tokenWeightedF1": round(float(tok_wt_f1), 4),
        "entityExactMatchF1": round(entity_f1, 4),
        "avgConfidence": round(float(np.mean(confs) * 100.0), 2),
        "tokenReport": tok_report,
        "entityReport": entity_report,
        "hardTestSet": hard_results,
        "realAiWrittenTestSet": ai_real_results,
        "realHumanTestSet": human_real_results,
        "cv5Fold": {
            "tokenF1Mean": round(float(np.mean(cv_tok_f1s)), 4),
            "tokenF1Std": round(float(np.std(cv_tok_f1s)), 4),
            "entityF1Mean": round(float(np.mean(cv_ent_f1s)), 4),
            "entityF1Std": round(float(np.std(cv_ent_f1s)), 4),
        },
        "artifacts": {"confusionMatrixPng": cm_png},
    }

    def _to_py(obj):
        if isinstance(obj, dict):
            return {k: _to_py(v) for k, v in obj.items()}
        if isinstance(obj, list):
            return [_to_py(v) for v in obj]
        if isinstance(obj, (np.integer,)):
            return int(obj)
        if isinstance(obj, (np.floating,)):
            return float(obj)
        return obj

    out_json = os.path.join(REPORTS_DIR, "nlp_eval.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(_to_py(results), f, indent=2)

    print("================ AGRINLP EVALUATION ================")
    print(f"Model Path:             {os.path.abspath(MODEL_PATH)}")
    print(f"Model SHA256:           {model_sha256}")
    print(f"Model MTime:            {model_mtime}")
    print(f"Test Sentences:         {len(test_items)} ({len(y_true_tok)} tokens)")
    print(f"Token Weighted F1:      {tok_wt_f1:.4f}")
    print(f"Entity Exact-Match F1:  {entity_f1:.4f}")
    print(f"5-Fold CV Token F1:     {results['cv5Fold']['tokenF1Mean']:.4f} +/- {results['cv5Fold']['tokenF1Std']:.4f}")
    print(f"5-Fold CV Entity F1:    {results['cv5Fold']['entityF1Mean']:.4f} +/- {results['cv5Fold']['entityF1Std']:.4f}")
    if hard_results:
        print(f"Hard Test ({hard_results['sentences']} sents) Token F1={hard_results['tokenWeightedF1']:.4f}, Entity F1={hard_results['entityExactMatchF1']:.4f}")
    if ai_real_results:
        print(f"AI-Written Real ({ai_real_results['sentences']} sents) Token F1={ai_real_results['tokenWeightedF1']:.4f}, Entity F1={ai_real_results['entityExactMatchF1']:.4f}")
    print(f"Human-Written Eval:     {human_real_results.get('status', 'evaluated')} (n={human_real_results.get('sentences', 0)})")
    print(seqeval_report(y_true_seq, y_pred_seq, zero_division=0))
    return results


if __name__ == "__main__":
    evaluate_nlp()
