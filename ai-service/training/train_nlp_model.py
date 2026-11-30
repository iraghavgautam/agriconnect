import os
import json
import time
import hashlib
import datetime
import joblib
import numpy as np
from sklearn.feature_extraction import DictVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, f1_score

def word_to_features(tokens: list[str], i: int) -> dict:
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

    # Context window: i - 1
    if i > 0:
        prev_word = tokens[i - 1]
        features.update({
            "prev_word.lower": prev_word.lower(),
            "prev_word.isdigit": prev_word.isdigit(),
            "prev_word.istitle": prev_word.istitle(),
        })
    else:
        features["BOS"] = True

    # Context window: i + 1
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

def sent_to_features(tokens: list[str]) -> list[dict]:
    return [word_to_features(tokens, i) for i in range(len(tokens))]

def load_data(filepath: str):
    X_features = []
    y_labels = []

    with open(filepath, "r", encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            item = json.loads(line)
            tokens = item["tokens"]
            labels = item["labels"]

            feats = sent_to_features(tokens)
            X_features.extend(feats)
            y_labels.extend(labels)

    return X_features, y_labels

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def train_nlp_model():
    train_file = os.path.join(BASE_DIR, "data", "nlp", "train.jsonl")
    test_file = os.path.join(BASE_DIR, "data", "nlp", "test.jsonl")

    if not os.path.exists(train_file) or not os.path.exists(test_file):
        from training.generate_nlp_data import generate_nlp_datasets
        generate_nlp_datasets()

    print("[AgriNLP] Loading tokenized BIO training data...")
    train_start = datetime.datetime.now().isoformat()
    with open(train_file, "r", encoding="utf-8") as tf:
        n_train_sentences = sum(1 for l in tf if l.strip())
    X_train_dict, y_train = load_data(train_file)
    X_test_dict, y_test = load_data(test_file)

    print(f"[AgriNLP] Vectorizing {len(X_train_dict)} tokens...")
    vectorizer = DictVectorizer(sparse=True)
    X_train = vectorizer.fit_transform(X_train_dict)
    X_test = vectorizer.transform(X_test_dict)

    print("[AgriNLP] Training Maximum Entropy / Logistic Regression sequence classifier (C=2.0)...")
    clf = LogisticRegression(
        C=2.0,
        solver="lbfgs",
        max_iter=1000,
        random_state=42
    )
    clf.fit(X_train, y_train)
    train_end = datetime.datetime.now().isoformat()

    # Evaluate
    y_pred = clf.predict(X_test)
    token_f1 = f1_score(y_test, y_pred, average="weighted")

    print("\n================ AGRINLP SEQUENCE TOKEN CLASSIFIER ================")
    print(f"Token Classification F1:  {token_f1:.4f}")
    print("====================================================================")
    print(classification_report(y_test, y_pred))

    model_dir = os.path.join(BASE_DIR, "app", "models")
    os.makedirs(model_dir, exist_ok=True)
    out_path = os.path.join(model_dir, "nlp_ner_model.joblib")

    payload = {
        "vectorizer": vectorizer,
        "classifier": clf,
        "classes": list(clf.classes_),
        "trainingMetadata": {
            "trainSentences": n_train_sentences,
            "trainTokens": len(y_train),
            "trainingStartTime": train_start,
            "trainingEndTime": train_end,
            "randomState": 42,
        },
        "metrics": {
            "token_f1": token_f1
        }
    }

    joblib.dump(payload, out_path)
    with open(out_path, "rb") as mf:
        sha256 = hashlib.sha256(mf.read()).hexdigest()
    print(f"[AgriNLP] Model saved to {out_path} (SHA256: {sha256})")
    return payload

if __name__ == "__main__":
    train_nlp_model()
