import os
import sys
import json
import joblib
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support,
    classification_report,
    confusion_matrix,
)
from sklearn.model_selection import StratifiedKFold, train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.neural_network import MLPClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.base import clone

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE_DIR)

REPORTS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "reports")
MODEL_PATH = os.path.join(BASE_DIR, "app", "models", "vision_ensemble.joblib")


def _load_vision_dataset():
    """Load saved vision dataset if available, otherwise fall back to generator."""
    npz_path = os.path.join(BASE_DIR, "data", "vision", "vision_dataset.npz")
    if os.path.exists(npz_path):
        data = np.load(npz_path, allow_pickle=True)
        if "X_test" in data and "y_test" in data and "X" in data and "y" in data:
            return data["X"], data["y"], data["X_test"], data["y_test"], "saved_npz"
    from training.train_vision import generate_empirically_grounded_dataset
    X, y = generate_empirically_grounded_dataset(1800)
    _, X_test, _, y_test = train_test_split(X, y, test_size=0.20, random_state=42, stratify=y)
    return X, y, X_test, y_test, "synthetic_generator"


def evaluate_vision():
    os.makedirs(REPORTS_DIR, exist_ok=True)
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(f"Vision model not found at {MODEL_PATH}")

    payload = joblib.load(MODEL_PATH)
    classes = list(payload["classes"])
    scaler = payload["scaler"]
    mlp = payload["mlp"]
    rf = payload["rf"]
    weights = payload.get("weights", (0.3, 0.7))

    X_all, y_all, X_test, y_test, data_source = _load_vision_dataset()
    X_test_scaled = scaler.transform(X_test)

    # Support both ensemble (MLP+RF) and single-model payloads
    if mlp is not None and rf is not None:
        p_mlp = mlp.predict_proba(X_test_scaled)
        p_rf = rf.predict_proba(X_test_scaled)
        p_ens = weights[0] * p_mlp + weights[1] * p_rf
    elif payload.get("classifier") is not None:
        p_ens = payload["classifier"].predict_proba(X_test_scaled)
    else:
        p_ens = rf.predict_proba(X_test_scaled)

    y_pred = np.argmax(p_ens, axis=1)
    max_conf = np.max(p_ens, axis=1)

    acc = float(accuracy_score(y_test, y_pred))
    prec_macro, rec_macro, f1_macro, _ = precision_recall_fscore_support(y_test, y_pred, average="macro", zero_division=0)
    prec_wt, rec_wt, f1_wt, _ = precision_recall_fscore_support(y_test, y_pred, average="weighted", zero_division=0)
    per_class_report = classification_report(y_test, y_pred, target_names=classes, output_dict=True, zero_division=0)
    cm = confusion_matrix(y_test, y_pred)

    # Per-class confidence distribution
    conf_dist = {}
    for idx, cls_name in enumerate(classes):
        mask = y_test == idx
        if np.any(mask):
            cls_confs = max_conf[mask] * 100.0
            conf_dist[cls_name] = {
                "mean": round(float(np.mean(cls_confs)), 2),
                "std": round(float(np.std(cls_confs)), 2),
                "min": round(float(np.min(cls_confs)), 2),
                "max": round(float(np.max(cls_confs)), 2),
            }

    # Calibration check (5 confidence bins)
    bins = np.linspace(0.0, 1.0, 6)
    calibration_bins = []
    ece = 0.0
    for b_idx in range(len(bins) - 1):
        lo, hi = bins[b_idx], bins[b_idx + 1]
        in_bin = (max_conf >= lo) & (max_conf <= hi if b_idx == len(bins) - 2 else max_conf < hi)
        if np.any(in_bin):
            bin_acc = float(np.mean(y_pred[in_bin] == y_test[in_bin]))
            bin_conf = float(np.mean(max_conf[in_bin]))
            count = int(np.sum(in_bin))
            ece += (count / len(y_test)) * abs(bin_acc - bin_conf)
            calibration_bins.append({
                "bin": f"{lo:.1f}-{hi:.1f}",
                "count": count,
                "avgConfidence": round(bin_conf, 4),
                "empiricalAccuracy": round(bin_acc, 4),
            })

    # 5-Fold Stratified Cross-Validation
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_accs, cv_f1s = [], []
    for train_idx, val_idx in skf.split(X_all, y_all):
        sc = StandardScaler()
        X_tr = sc.fit_transform(X_all[train_idx])
        X_va = sc.transform(X_all[val_idx])
        if mlp is not None and rf is not None:
            m_cv = clone(mlp)
            r_cv = clone(rf)
            m_cv.fit(X_tr, y_all[train_idx])
            r_cv.fit(X_tr, y_all[train_idx])
            p_cv = weights[0] * m_cv.predict_proba(X_va) + weights[1] * r_cv.predict_proba(X_va)
        else:
            c_cv = clone(payload.get("classifier") or rf)
            c_cv.fit(X_tr, y_all[train_idx])
            p_cv = c_cv.predict_proba(X_va)
        pred_cv = np.argmax(p_cv, axis=1)
        cv_accs.append(float(accuracy_score(y_all[val_idx], pred_cv)))
        cv_f1s.append(float(precision_recall_fscore_support(y_all[val_idx], pred_cv, average="weighted", zero_division=0)[2]))

    # Plot Confusion Matrix PNG
    cm_png = os.path.join(REPORTS_DIR, "vision_confusion_matrix.png")
    plt.figure(figsize=(6, 5))
    sns.heatmap(cm, annot=True, fmt="d", cmap="YlGn", xticklabels=classes, yticklabels=classes)
    plt.title("CropVision Confusion Matrix (Held-Out Test)")
    plt.ylabel("Actual Grade")
    plt.xlabel("Predicted Grade")
    plt.tight_layout()
    plt.savefig(cm_png, dpi=150)
    plt.close()

    # Save Confusion Matrix JSON
    cm_json = os.path.join(REPORTS_DIR, "vision_confusion_matrix.json")
    with open(cm_json, "w", encoding="utf-8") as f:
        json.dump({"classes": classes, "matrix": cm.tolist()}, f, indent=2)

    # Optional real-image folder evaluation
    real_dir = os.path.join(BASE_DIR, "data", "vision", "real")
    real_eval = "not evaluated"
    if os.path.isdir(real_dir):
        from app.services.image_preprocessing import extract_36_features
        from PIL import Image
        import glob
        rx, ry = [], []
        for fname, lbl in [("Grade_A", 0), ("Grade_B", 1), ("Grade_C", 2)]:
            fp_dir = os.path.join(real_dir, fname)
            if os.path.isdir(fp_dir):
                for ext in ("*.jpg", "*.jpeg", "*.png", "*.webp"):
                    for fp in glob.glob(os.path.join(fp_dir, ext)):
                        img = Image.open(fp).convert("RGB").resize((224, 224), Image.Resampling.LANCZOS)
                        feat, _ = extract_36_features(img)
                        rx.append(feat)
                        ry.append(lbl)
        if rx:
            rx_sc = scaler.transform(np.array(rx, dtype=np.float32))
            rp = weights[0] * mlp.predict_proba(rx_sc) + weights[1] * rf.predict_proba(rx_sc)
            real_eval = round(float(accuracy_score(ry, np.argmax(rp, axis=1))), 4)

    results = {
        "dataSource": "augmented/synthetic-realistic, real-image validation pending",
        "realImageAccuracy": real_eval,
        "weights": list(weights),
        "testSamples": int(len(y_test)),
        "testAccuracy": round(acc, 4),
        "macroPrecision": round(float(prec_macro), 4),
        "macroRecall": round(float(rec_macro), 4),
        "macroF1": round(float(f1_macro), 4),
        "weightedPrecision": round(float(prec_wt), 4),
        "weightedRecall": round(float(rec_wt), 4),
        "weightedF1": round(float(f1_wt), 4),
        "avgConfidence": round(float(np.mean(max_conf) * 100.0), 2),
        "expectedCalibrationError": round(float(ece), 4),
        "confidenceDistribution": conf_dist,
        "calibrationBins": calibration_bins,
        "perClassReport": per_class_report,
        "cv5Fold": {
            "accuracyMean": round(float(np.mean(cv_accs)), 4),
            "accuracyStd": round(float(np.std(cv_accs)), 4),
            "weightedF1Mean": round(float(np.mean(cv_f1s)), 4),
            "weightedF1Std": round(float(np.std(cv_f1s)), 4),
        },
        "artifacts": {
            "confusionMatrixPng": cm_png,
            "confusionMatrixJson": cm_json,
        },
    }

    out_json = os.path.join(REPORTS_DIR, "vision_eval.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    print("================ CROPVISION EVALUATION ================")
    print(f"Data Source:       {data_source} (n_test={len(y_test)})")
    print(f"Test Accuracy:     {acc * 100:.2f}%")
    print(f"Macro F1 / Wt F1:  {f1_macro:.4f} / {f1_wt:.4f}")
    print(f"5-Fold CV Acc:     {results['cv5Fold']['accuracyMean']*100:.2f}% +/- {results['cv5Fold']['accuracyStd']*100:.2f}%")
    print(f"5-Fold CV Wt F1:   {results['cv5Fold']['weightedF1Mean']:.4f} +/- {results['cv5Fold']['weightedF1Std']:.4f}")
    print(f"ECE Calibration:   {ece:.4f}")
    print(classification_report(y_test, y_pred, target_names=classes, zero_division=0))
    return results


if __name__ == "__main__":
    evaluate_vision()
