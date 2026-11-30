import os
import sys
import csv
import math
import json
import joblib
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
from sklearn.model_selection import KFold, train_test_split
from sklearn.base import clone

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE_DIR)

REPORTS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "reports")
MODEL_PATH = os.path.join(BASE_DIR, "app", "models", "price_model.joblib")


def _mape(y_true, y_pred):
    y_true = np.asarray(y_true, dtype=np.float64)
    y_pred = np.asarray(y_pred, dtype=np.float64)
    return float(np.mean(np.abs((y_true - y_pred) / np.maximum(y_true, 1e-6))) * 100.0)


def evaluate_price():
    os.makedirs(REPORTS_DIR, exist_ok=True)
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(f"Price model not found at {MODEL_PATH}")

    payload = joblib.load(MODEL_PATH)
    model = payload["model"]
    crop_enc = payload["crop_encoder"]
    dist_enc = payload["district_encoder"]
    seas_enc = payload["season_encoder"]

    csv_path = os.path.join(BASE_DIR, "data", "crop_prices.csv")
    rows = []
    with open(csv_path, "r", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            rows.append(r)

    X, y = [], []
    meta = []
    for r in rows:
        c_val = crop_enc.transform([r["crop"]])[0]
        d_val = dist_enc.transform([r["district"]])[0]
        s_val = seas_enc.transform([r["season"]])[0]
        yr_num = int(r["year"])
        X.append([
            c_val,
            d_val,
            s_val,
            float(r["month_sin"]),
            float(r["month_cos"]),
            float(r["rainfall_mm"]),
            float(r["temperature_avg"]),
            float(yr_num - 2020),
        ])
        y.append(float(r["price_per_unit"]))
        meta.append({"crop": r["crop"], "district": r["district"], "season": r["season"], "year": yr_num})

    X = np.array(X, dtype=np.float32)
    y = np.array(y, dtype=np.float32)

    X_train, X_test, y_train, y_test, _, meta_test = train_test_split(
        X, y, meta, test_size=0.20, random_state=42
    )

    y_pred = model.predict(X_test)
    r2 = float(r2_score(y_test, y_pred))
    mae = float(mean_absolute_error(y_test, y_pred))
    rmse = float(math.sqrt(mean_squared_error(y_test, y_pred)))
    mape = _mape(y_test, y_pred)

    # ±8% band coverage check + Quantile Interval Coverage
    in_8pct = np.mean((y_test >= 0.92 * y_pred) & (y_test <= 1.08 * y_pred)) * 100.0
    q10_model = payload.get("q10_model")
    q90_model = payload.get("q90_model")
    quantile_cov = payload.get("quantile_interval_coverage_pct")
    if q10_model is not None and q90_model is not None and quantile_cov is None:
        ql = q10_model.predict(X_test)
        qh = q90_model.predict(X_test)
        quantile_cov = round(float(np.mean((y_test >= ql) & (y_test <= qh)) * 100.0), 2)

    # Breakdown by crop, district, season
    def _breakdown(key):
        groups = {}
        for yt, yp, m in zip(y_test, y_pred, meta_test):
            groups.setdefault(m[key], []).append((float(yt), float(yp)))
        out = {}
        for k, vals in sorted(groups.items()):
            yt_g = [v[0] for v in vals]
            yp_g = [v[1] for v in vals]
            out[k] = {
                "count": len(vals),
                "mae": round(float(mean_absolute_error(yt_g, yp_g)), 2),
                "rmse": round(float(math.sqrt(mean_squared_error(yt_g, yp_g))), 2),
                "mape": round(_mape(yt_g, yp_g), 2),
            }
        return out

    # 5-Fold Cross-Validation
    kf = KFold(n_splits=5, shuffle=True, random_state=42)
    cv_r2s, cv_maes, cv_rmses = [], [], []
    for tr_idx, va_idx in kf.split(X):
        m_cv = clone(model)
        m_cv.fit(X[tr_idx], y[tr_idx])
        p_cv = m_cv.predict(X[va_idx])
        cv_r2s.append(float(r2_score(y[va_idx], p_cv)))
        cv_maes.append(float(mean_absolute_error(y[va_idx], p_cv)))
        cv_rmses.append(float(math.sqrt(mean_squared_error(y[va_idx], p_cv))))

    # Scatter plot: Actual vs Predicted
    scatter_png = os.path.join(REPORTS_DIR, "price_actual_vs_predicted.png")
    plt.figure(figsize=(6, 5))
    plt.scatter(y_test, y_pred, alpha=0.4, s=15, color="#34432B")
    lims = [min(y_test.min(), y_pred.min()), max(y_test.max(), y_pred.max())]
    plt.plot(lims, lims, "r--", linewidth=1.5, label="Ideal (y=x)")
    plt.xlabel("Actual Price (Rs/kg)")
    plt.ylabel("Predicted Price (Rs/kg)")
    plt.title(f"Fair-Price Predictor: Actual vs Predicted (R²={r2:.4f})")
    plt.legend()
    plt.tight_layout()
    plt.savefig(scatter_png, dpi=150)
    plt.close()

    # Residual plot
    residuals = y_test - y_pred
    resid_png = os.path.join(REPORTS_DIR, "price_residuals.png")
    plt.figure(figsize=(6, 4))
    plt.scatter(y_pred, residuals, alpha=0.4, s=15, color="#C9962C")
    plt.axhline(0, color="black", linestyle="--", linewidth=1)
    plt.xlabel("Predicted Price (Rs/kg)")
    plt.ylabel("Residual (Actual - Predicted)")
    plt.title(f"Residual Plot (MAE=Rs.{mae:.2f}, RMSE=Rs.{rmse:.2f})")
    plt.tight_layout()
    plt.savefig(resid_png, dpi=150)
    plt.close()

    results = {
        "modelName": payload.get("model_name", type(model).__name__),
        "testSamples": int(len(y_test)),
        "r2Score": round(r2, 4),
        "mae": round(mae, 2),
        "rmse": round(rmse, 2),
        "mapePercent": round(mape, 2),
        "band8PctCoverage": round(float(in_8pct), 2),
        "intervalCoverage": quantile_cov,
        "cqrSelectedVariant": payload.get("cqr_selected_variant"),
        "cqrSelection": payload.get("cqr_selection"),
        "cqrVariants": payload.get("cqr_variants"),
        "cqrCoverageLabel": f"nominal 80%, observed {quantile_cov}%",
        "temporalSplit": payload.get("temporal_metrics"),
        "modelComparison": payload.get("comparison"),
        "randomSplitLeakagePct": payload.get("random_split_leakage_pct"),
        "breakdownByCrop": _breakdown("crop"),
        "breakdownByDistrict": _breakdown("district"),
        "breakdownBySeason": _breakdown("season"),
        "cv5Fold": {
            "r2Mean": round(float(np.mean(cv_r2s)), 4),
            "r2Std": round(float(np.std(cv_r2s)), 4),
            "maeMean": round(float(np.mean(cv_maes)), 2),
            "maeStd": round(float(np.std(cv_maes)), 2),
            "rmseMean": round(float(np.mean(cv_rmses)), 2),
            "rmseStd": round(float(np.std(cv_rmses)), 2),
        },
        "artifacts": {
            "scatterPng": scatter_png,
            "residualPng": resid_png,
        },
    }

    out_json = os.path.join(REPORTS_DIR, "price_eval.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    print("================ FAIR-PRICE EVALUATION ================")
    print(f"Model:             {results['modelName']}")
    print(f"R² Score:          {r2:.4f}")
    print(f"MAE / RMSE:        Rs. {mae:.2f} / Rs. {rmse:.2f} (MAPE: {mape:.2f}%)")
    print(f"±8% Band Coverage: {in_8pct:.1f}%")
    print(f"5-Fold CV R²:      {results['cv5Fold']['r2Mean']:.4f} +/- {results['cv5Fold']['r2Std']:.4f}")
    print(f"5-Fold CV MAE:     Rs. {results['cv5Fold']['maeMean']:.2f} +/- {results['cv5Fold']['maeStd']:.2f}")
    return results


if __name__ == "__main__":
    evaluate_price()
