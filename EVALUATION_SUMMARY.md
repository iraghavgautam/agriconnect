# AgriConnect AI/ML Evaluation Summary

**Generated:** 2026-11-30T01:42:34.561524

## 1. CropVision (Computer Vision)
- **Data Source:** `augmented/synthetic-realistic, real-image validation pending` (135 test samples)
- **Real-Image Accuracy (`data/vision/real/`):** not evaluated
- **Test Accuracy:** 74.07% | **Weighted F1:** 0.7412 | **Macro F1:** 0.7412
- **5-Fold CV Accuracy:** 78.33% ± 4.02%
- **Avg Confidence:** 65.89% | **ECE:** 0.0875
- **Confusion Matrix:** `ai-service/evaluation/reports/vision_confusion_matrix.png`

## 2. AgriNLP (Voice-to-Market BIO NER)
- **Template-Disjoint Held-out (300 sents):** Token F1 = 0.9747 | Entity Exact-Match F1 = 0.9649
- **5-Fold CV (on train):** Token F1 = 0.9997 ± 0.0003 | Entity F1 = 0.9988 ± 0.0010
- **Hard/Hinglish/Noisy Test (110 sents):** Token F1 = 0.9668 | Entity Exact-Match F1 = 0.9667
- **AI-Written Messy Hinglish (`test_real_ai_written.jsonl`, 65 sents — NOT human-collected; likely optimistic):** Token F1 = 0.9443 | Entity Exact-Match F1 = 0.9234
- **Human-Written Eval (`test_real_human.jsonl`):** not evaluated (n=0 < 10)
- **Confusion Matrix:** `ai-service/evaluation/reports/nlp_confusion_matrix.png`

## 3. Fair-Price Predictor (Temporal Split Headline)
- **Selected Model:** LGBMRegressor (comparable to GradientBoosting & XGBoost; differences < 0.005 R² are within noise)
- **Temporal Split (Train ≤ 2024, Test ≥ 2025):** R² = 0.9610, MAE = ₹1.87, RMSE = ₹2.51
- **CQR Prediction Interval (recent_6m_2024):** nominal 80%, observed 63.2%
- **Random-split CV (optimistic, 88.6% crop/district/month overlap):** R² = 0.9790 ± 0.0022, MAE = ₹1.32 ± ₹0.04
- **Plots:** `ai-service/evaluation/reports/price_actual_vs_predicted.png`, `ai-service/evaluation/reports/price_residuals.png`

### Temporal Split Model Comparison (Train ≤ 2024, Test ≥ 2025)
| Model | R² | MAE (₹/kg) | RMSE (₹/kg) |
|-------|----|-----------|------------|
| Baseline_CropDistrictAvg | 0.7356 | ₹4.59 | ₹6.53 |
| RandomForestRegressor | 0.9572 | ₹2.01 | ₹2.63 |
| GradientBoostingRegressor | 0.9590 | ₹1.92 | ₹2.57 |
| XGBRegressor | 0.9586 | ₹1.93 | ₹2.58 |
| LGBMRegressor | 0.9610 | ₹1.87 | ₹2.51 |
