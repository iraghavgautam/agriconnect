import os
import sys
import json
import datetime
import numpy as np

EVAL_DIR = os.path.dirname(os.path.abspath(__file__))
AI_SERVICE_DIR = os.path.dirname(EVAL_DIR)
ROOT_DIR = os.path.dirname(AI_SERVICE_DIR)
REPORTS_DIR = os.path.join(EVAL_DIR, "reports")

sys.path.insert(0, AI_SERVICE_DIR)
sys.path.insert(0, EVAL_DIR)

from evaluate_vision import evaluate_vision
from evaluate_nlp import evaluate_nlp
from evaluate_price import evaluate_price


def _to_py(obj):
    if isinstance(obj, dict):
        return {k: _to_py(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_to_py(v) for v in obj]
    if isinstance(obj, np.integer):
        return int(obj)
    if isinstance(obj, np.floating):
        return float(obj)
    return obj


def run_all():
    os.makedirs(REPORTS_DIR, exist_ok=True)

    # Preserve previous report under legacy key if present
    main_report_path = os.path.join(AI_SERVICE_DIR, "evaluation_report.json")
    legacy_data = None
    if os.path.exists(main_report_path):
        try:
            with open(main_report_path, "r", encoding="utf-8") as f:
                prev = json.load(f)
            legacy_data = prev.get("legacy") or prev.get("models")
        except Exception:
            legacy_data = None

    v_res = evaluate_vision()
    n_res = evaluate_nlp()
    p_res = evaluate_price()

    temporal = p_res.get("temporalSplit") or {}
    headline_r2 = temporal.get("r2", p_res["r2Score"])
    headline_mae = temporal.get("mae", p_res["mae"])
    headline_rmse = temporal.get("rmse", p_res["rmse"])

    combined = {
        "reportDate": datetime.datetime.now().isoformat(),
        "models": {
            "computerVision": {
                "name": "CropVision Ensemble",
                "task": "Quality Grading (A/B/C) & Defect Analysis",
                "dataSource": v_res["dataSource"],
                "realImageAccuracy": v_res.get("realImageAccuracy", "not evaluated"),
                "weights": v_res["weights"],
                "testAccuracy": v_res["testAccuracy"],
                "macroF1": v_res["macroF1"],
                "weightedF1": v_res["weightedF1"],
                "avgConfidence": v_res["avgConfidence"],
                "expectedCalibrationError": v_res["expectedCalibrationError"],
                "cv5Fold": v_res["cv5Fold"],
            },
            "nlp": {
                "name": "AgriNLP Sequence Token Classifier (BIO NER)",
                "task": "Spoken Transcript Entity Extraction",
                "modelProvenance": n_res.get("modelProvenance"),
                "tokenF1": n_res["tokenWeightedF1"],
                "entityExactMatchF1": n_res["entityExactMatchF1"],
                "entityReport": n_res["entityReport"],
                "avgConfidence": n_res["avgConfidence"],
                "hardTestSet": n_res.get("hardTestSet"),
                "realAiWrittenTestSet": n_res.get("realAiWrittenTestSet"),
                "realHumanTestSet": n_res.get("realHumanTestSet"),
                "cv5Fold": n_res["cv5Fold"],
            },
            "pricePrediction": {
                "name": p_res["modelName"],
                "task": "Localized Benchmark Price Forecasting (Temporal Split Headline: Train<=2024, Test>=2025)",
                "r2Score": headline_r2,
                "mae": headline_mae,
                "rmse": headline_rmse,
                "intervalCoverage": p_res.get("intervalCoverage"),
                "cqrSelectedVariant": p_res.get("cqrSelectedVariant"),
                "cqrSelection": p_res.get("cqrSelection"),
                "cqrCoverageLabel": p_res.get("cqrCoverageLabel"),
                "cqrVariants": p_res.get("cqrVariants"),
                "comparisonNote": "LGBMRegressor, GradientBoostingRegressor, and XGBRegressor are comparable; differences under 0.005 R² are within noise.",
                "comparison": p_res.get("modelComparison"),
                "randomSplitCvOptimistic": {
                    "label": "Random-split CV (optimistic, has crop/district/month overlap)",
                    "overlapPct": p_res.get("randomSplitLeakagePct"),
                    "r2Score": p_res["r2Score"],
                    "mae": p_res["mae"],
                    "rmse": p_res["rmse"],
                    "cv5Fold": p_res["cv5Fold"],
                },
            },
        },
        "legacy": legacy_data,
    }

    for path in [
        os.path.join(REPORTS_DIR, "evaluation_report.json"),
        main_report_path,
    ]:
        with open(path, "w", encoding="utf-8") as f:
            json.dump(_to_py(combined), f, indent=2)

    summary_lines = [
        "# AgriConnect AI/ML Evaluation Summary",
        "",
        f"**Generated:** {combined['reportDate']}",
        "",
        "## 1. CropVision (Computer Vision)",
        f"- **Data Source:** `{v_res['dataSource']}` ({v_res['testSamples']} test samples)",
        f"- **Real-Image Accuracy (`data/vision/real/`):** {v_res.get('realImageAccuracy', 'not evaluated')}",
        f"- **Test Accuracy:** {v_res['testAccuracy']*100:.2f}% | **Weighted F1:** {v_res['weightedF1']:.4f} | **Macro F1:** {v_res['macroF1']:.4f}",
        f"- **5-Fold CV Accuracy:** {v_res['cv5Fold']['accuracyMean']*100:.2f}% ± {v_res['cv5Fold']['accuracyStd']*100:.2f}%",
        f"- **Avg Confidence:** {v_res['avgConfidence']}% | **ECE:** {v_res['expectedCalibrationError']}",
        f"- **Confusion Matrix:** `ai-service/evaluation/reports/vision_confusion_matrix.png`",
        "",
        "## 2. AgriNLP (Voice-to-Market BIO NER)",
        f"- **Template-Disjoint Held-out ({n_res['testSentences']} sents):** Token F1 = {n_res['tokenWeightedF1']:.4f} | Entity Exact-Match F1 = {n_res['entityExactMatchF1']:.4f}",
        f"- **5-Fold CV (on train):** Token F1 = {n_res['cv5Fold']['tokenF1Mean']:.4f} ± {n_res['cv5Fold']['tokenF1Std']:.4f} | Entity F1 = {n_res['cv5Fold']['entityF1Mean']:.4f} ± {n_res['cv5Fold']['entityF1Std']:.4f}",
    ]
    if n_res.get("hardTestSet"):
        ht = n_res["hardTestSet"]
        summary_lines.append(
            f"- **Hard/Hinglish/Noisy Test ({ht['sentences']} sents):** Token F1 = {ht['tokenWeightedF1']:.4f} | Entity Exact-Match F1 = {ht['entityExactMatchF1']:.4f}"
        )
    if n_res.get("realAiWrittenTestSet"):
        rt = n_res["realAiWrittenTestSet"]
        summary_lines.append(
            f"- **AI-Written Messy Hinglish (`test_real_ai_written.jsonl`, {rt['sentences']} sents — NOT human-collected; likely optimistic):** Token F1 = {rt['tokenWeightedF1']:.4f} | Entity Exact-Match F1 = {rt['entityExactMatchF1']:.4f}"
        )
    ht_hum = n_res.get("realHumanTestSet") or {}
    if ht_hum.get("status") == "not evaluated":
        summary_lines.append(f"- **Human-Written Eval (`test_real_human.jsonl`):** not evaluated (n={ht_hum.get('sentences', 0)} < 10)")
    elif ht_hum:
        summary_lines.append(
            f"- **Human-Written Eval (`test_real_human.jsonl`, {ht_hum['sentences']} sents):** Token F1 = {ht_hum['tokenWeightedF1']:.4f} | Entity Exact-Match F1 = {ht_hum['entityExactMatchF1']:.4f}"
        )
    summary_lines += [
        f"- **Confusion Matrix:** `ai-service/evaluation/reports/nlp_confusion_matrix.png`",
        "",
        "## 3. Fair-Price Predictor (Temporal Split Headline)",
        f"- **Selected Model:** {p_res['modelName']} (comparable to GradientBoosting & XGBoost; differences < 0.005 R² are within noise)",
        f"- **Temporal Split (Train ≤ 2024, Test ≥ 2025):** R² = {headline_r2:.4f}, MAE = ₹{headline_mae:.2f}, RMSE = ₹{headline_rmse:.2f}",
        f"- **CQR Prediction Interval ({p_res.get('cqrSelectedVariant')}):** {p_res.get('cqrCoverageLabel')}",
        f"- **Random-split CV (optimistic, {p_res.get('randomSplitLeakagePct')}% crop/district/month overlap):** R² = {p_res['cv5Fold']['r2Mean']:.4f} ± {p_res['cv5Fold']['r2Std']:.4f}, MAE = ₹{p_res['cv5Fold']['maeMean']:.2f} ± ₹{p_res['cv5Fold']['maeStd']:.2f}",
        f"- **Plots:** `ai-service/evaluation/reports/price_actual_vs_predicted.png`, `ai-service/evaluation/reports/price_residuals.png`",
    ]
    if p_res.get("modelComparison"):
        summary_lines += [
            "",
            "### Temporal Split Model Comparison (Train ≤ 2024, Test ≥ 2025)",
            "| Model | R² | MAE (₹/kg) | RMSE (₹/kg) |",
            "|-------|----|-----------|------------|",
        ]
        for m_name, m_vals in p_res["modelComparison"].items():
            summary_lines.append(f"| {m_name} | {m_vals['r2']:.4f} | ₹{m_vals['mae']:.2f} | ₹{m_vals['rmse']:.2f} |")
    summary_lines.append("")

    summary_md = "\n".join(summary_lines)
    for md_path in [
        os.path.join(REPORTS_DIR, "EVALUATION_SUMMARY.md"),
        os.path.join(ROOT_DIR, "EVALUATION_SUMMARY.md"),
    ]:
        with open(md_path, "w", encoding="utf-8") as f:
            f.write(summary_md)

    print(f"\n[Evaluation] Saved combined report to {main_report_path}")
    print(f"[Evaluation] Saved summary to {os.path.join(ROOT_DIR, 'EVALUATION_SUMMARY.md')}")
    return combined


if __name__ == "__main__":
    run_all()
