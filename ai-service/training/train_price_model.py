import os
import csv
import math
import joblib
import numpy as np
from sklearn.base import clone
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from xgboost import XGBRegressor
from lightgbm import LGBMRegressor

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_agmarknet_csv(agmarknet_path: str):
    """
    Loader for real Agmarknet / data.gov.in mandi price CSVs.
    Expected columns: Commodity, District, Arrival_Date (DD/MM/YYYY or YYYY-MM-DD), Modal_Price (Rs/Quintal).
    Converts Modal_Price from Rs/Quintal to Rs/Kg (/100).
    """
    rows = []
    with open(agmarknet_path, "r", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            crop = r.get("Commodity", "").strip().title()
            district = r.get("District", "").strip().title()
            date_str = r.get("Arrival_Date", "").strip()
            modal = float(r.get("Modal_Price", 0) or 0)
            if not crop or not district or not date_str or modal <= 0:
                continue
            parts = date_str.replace("-", "/").split("/")
            if len(parts[0]) == 4:
                year, month = int(parts[0]), int(parts[1])
            else:
                month, year = int(parts[1]), int(parts[2])
            season = "Kharif" if 6 <= month <= 10 else ("Rabi" if month in [11, 12, 1, 2, 3] else "Zaid")
            rain = 220.0 if season == "Kharif" else (18.0 if season == "Rabi" else 35.0)
            temp = 29.5 if season == "Kharif" else (19.5 if season == "Rabi" else 36.5)
            rows.append({
                "crop": crop,
                "district": district,
                "month": str(month),
                "year": str(year),
                "season": season,
                "rainfall_mm": str(rain),
                "temperature_avg": str(temp),
                "month_sin": str(round(math.sin(2 * math.pi * month / 12.0), 4)),
                "month_cos": str(round(math.cos(2 * math.pi * month / 12.0), 4)),
                "price_per_unit": str(round(modal / 100.0, 2)),
            })
    return rows


def _evaluate_cqr(q10_m, q90_m, X_cal, y_cal, cal_crops, X_test, y_test, test_crops, alpha: float = 0.20):
    """Computes Mondrian (per-crop) + global CQR conformity quantiles on calibration set and evaluates on test set."""
    cal_lo = q10_m.predict(X_cal)
    cal_hi = q90_m.predict(X_cal)
    scores = np.maximum(cal_lo - y_cal, y_cal - cal_hi)
    n = len(scores)
    q_level = min(1.0, (1.0 - alpha) * (1.0 + 1.0 / max(n, 1)))
    global_q_hat = float(np.quantile(scores, q_level))

    # Per-crop Mondrian q_hat
    per_crop_q_hat = {}
    for c in sorted(set(cal_crops)):
        c_mask = np.array([cc == c for cc in cal_crops])
        c_scores = scores[c_mask]
        nc = len(c_scores)
        if nc >= 10:
            qc_level = min(1.0, (1.0 - alpha) * (1.0 + 1.0 / nc))
            per_crop_q_hat[c] = round(float(np.quantile(c_scores, qc_level)), 3)
        else:
            per_crop_q_hat[c] = round(global_q_hat, 3)

    t_q_hats = np.array([per_crop_q_hat.get(tc, global_q_hat) for tc in test_crops], dtype=np.float32)
    t_lo = np.maximum(1.0, q10_m.predict(X_test) - t_q_hats)
    t_hi = q90_m.predict(X_test) + t_q_hats
    covered = (y_test >= t_lo) & (y_test <= t_hi)
    emp_cov = float(np.mean(covered) * 100.0)
    mean_width = float(np.mean(t_hi - t_lo))

    per_crop = {}
    flagged_crops = []
    for c in sorted(set(test_crops)):
        mask = np.array([tc == c for tc in test_crops])
        c_cov = float(np.mean(covered[mask]) * 100.0)
        per_crop[c] = round(c_cov, 1)
        if c_cov < 70.0:
            flagged_crops.append(c)

    return {
        "calibrationSamples": int(n),
        "qHat": round(global_q_hat, 3),
        "perCropQHat": per_crop_q_hat,
        "empiricalCoveragePct": round(emp_cov, 1),
        "meanIntervalWidth": round(mean_width, 2),
        "perCropCoveragePct": per_crop,
        "flaggedCropsBelow70Pct": flagged_crops,
    }


def train_price_model():
    agmarknet_path = os.path.join(BASE_DIR, "data", "agmarknet_prices.csv")
    csv_path = os.path.join(BASE_DIR, "data", "crop_prices.csv")

    if os.path.exists(agmarknet_path):
        print(f"[Price Model] Loading REAL Agmarknet CSV from {agmarknet_path}...")
        data_rows = load_agmarknet_csv(agmarknet_path)
        data_source = "agmarknet_real"
    else:
        if not os.path.exists(csv_path):
            from training.generate_price_data import generate_crop_price_dataset
            generate_crop_price_dataset(csv_path, 5000)
        print(f"[Price Model] Reading synthetic mandi dataset from {csv_path}...")
        with open(csv_path, "r", encoding="utf-8") as f:
            data_rows = list(csv.DictReader(f))
        data_source = "synthetic_crop_prices_csv"

    crops = [r["crop"] for r in data_rows]
    districts = [r["district"] for r in data_rows]
    seasons = [r["season"] for r in data_rows]

    crop_encoder = LabelEncoder().fit(crops)
    district_encoder = LabelEncoder().fit(districts)
    season_encoder = LabelEncoder().fit(seasons)

    X, y, years, months, keys = [], [], [], [], []
    for r in data_rows:
        c_val = crop_encoder.transform([r["crop"]])[0]
        d_val = district_encoder.transform([r["district"]])[0]
        s_val = season_encoder.transform([r["season"]])[0]
        yr = int(r["year"])
        mo = int(r["month"])
        X.append([
            c_val, d_val, s_val,
            float(r["month_sin"]), float(r["month_cos"]),
            float(r["rainfall_mm"]), float(r["temperature_avg"]),
            float(yr - 2020),
        ])
        y.append(float(r["price_per_unit"]))
        years.append(yr)
        months.append(mo)
        keys.append((r["crop"], r["district"], mo, yr))

    X = np.array(X, dtype=np.float32)
    y = np.array(y, dtype=np.float32)
    years = np.array(years)
    months = np.array(months)

    # Leakage check on random split
    idx_all = np.arange(len(X))
    tr_idx_r, te_idx_r = train_test_split(idx_all, test_size=0.20, random_state=42)
    train_keys = set(keys[i] for i in tr_idx_r)
    test_keys = [keys[i] for i in te_idx_r]
    leak_pct = sum(1 for k in test_keys if k in train_keys) / len(test_keys) * 100.0

    # Temporal Split for point model: train <= 2024, test >= 2025
    tr_mask = years <= 2024
    te_mask = years >= 2025
    X_train_t, y_train_t = X[tr_mask], y[tr_mask]
    X_test_t, y_test_t = X[te_mask], y[te_mask]
    test_crops = [crops[i] for i in np.where(te_mask)[0]]

    # Baseline
    pair_means = {}
    for i in np.where(tr_mask)[0]:
        k = (data_rows[i]["crop"], data_rows[i]["district"])
        pair_means.setdefault(k, []).append(float(y[i]))
    pair_avg = {k: float(np.mean(v)) for k, v in pair_means.items()}
    y_base_t = np.array([pair_avg.get((data_rows[i]["crop"], data_rows[i]["district"]), float(np.mean(y_train_t))) for i in np.where(te_mask)[0]])

    candidates = {
        "RandomForestRegressor": RandomForestRegressor(n_estimators=150, max_depth=14, min_samples_split=5, random_state=42, n_jobs=-1),
        "GradientBoostingRegressor": GradientBoostingRegressor(n_estimators=180, max_depth=5, learning_rate=0.06, random_state=42),
        "XGBRegressor": XGBRegressor(n_estimators=180, max_depth=5, learning_rate=0.06, random_state=42, verbosity=0),
        "LGBMRegressor": LGBMRegressor(n_estimators=180, max_depth=6, learning_rate=0.06, random_state=42, verbose=-1),
    }

    comparison = {
        "Baseline_CropDistrictAvg": {
            "r2": round(float(r2_score(y_test_t, y_base_t)), 4),
            "mae": round(float(mean_absolute_error(y_test_t, y_base_t)), 2),
            "rmse": round(float(math.sqrt(mean_squared_error(y_test_t, y_base_t))), 2),
        }
    }

    best_name, best_model, best_mae = None, None, float("inf")
    for name, m in candidates.items():
        m.fit(X_train_t, y_train_t)
        preds = m.predict(X_test_t)
        r2_t = float(r2_score(y_test_t, preds))
        mae_t = float(mean_absolute_error(y_test_t, preds))
        rmse_t = float(math.sqrt(mean_squared_error(y_test_t, preds)))
        comparison[name] = {"r2": round(r2_t, 4), "mae": round(mae_t, 2), "rmse": round(rmse_t, 2)}
        if mae_t < best_mae:
            best_mae, best_name, best_model = mae_t, name, m

    # --- TASK 2 & 3: Conformalized Quantile Regression (CQR) with Pre-2025 Validation Selection ---
    # Step A: Backtest both strategies on pre-2025 data ONLY (train <= 2022, calibrate on 2023, validate on 2024)
    val_tr_mask = years <= 2022
    val_cal_full_mask = years == 2023
    val_cal_recent6_mask = (years == 2023) & (months >= 7)
    val_target_mask = years == 2024
    val_crops = [crops[i] for i in np.where(val_target_mask)[0]]

    q10_val = GradientBoostingRegressor(loss="quantile", alpha=0.10, n_estimators=150, max_depth=4, learning_rate=0.06, random_state=42)
    q90_val = GradientBoostingRegressor(loss="quantile", alpha=0.90, n_estimators=150, max_depth=4, learning_rate=0.06, random_state=42)
    q10_val.fit(X[val_tr_mask], y[val_tr_mask])
    q90_val.fit(X[val_tr_mask], y[val_tr_mask])

    val_cal_full_crops = [crops[i] for i in np.where(val_cal_full_mask)[0]]
    val_cal_rec6_crops = [crops[i] for i in np.where(val_cal_recent6_mask)[0]]

    val_full_res = _evaluate_cqr(q10_val, q90_val, X[val_cal_full_mask], y[val_cal_full_mask], val_cal_full_crops, X[val_target_mask], y[val_target_mask], val_crops)
    val_recent6_res = _evaluate_cqr(q10_val, q90_val, X[val_cal_recent6_mask], y[val_cal_recent6_mask], val_cal_rec6_crops, X[val_target_mask], y[val_target_mask], val_crops)

    # Pre-defined selection rule (no test peeking): pick variant with 2024 validation coverage closest to nominal 80%
    if abs(val_recent6_res["empiricalCoveragePct"] - 80.0) <= abs(val_full_res["empiricalCoveragePct"] - 80.0):
        selected_cqr_name = "recent_6m_2024"
    else:
        selected_cqr_name = "full_2024"

    cqr_selection = {
        "rule": "Pre-2025 backtest (train <= 2022, calibrate on 2023 window, validate on 2024); pick variant with validation coverage closest to nominal 80%.",
        "validationWindow": "2024 (pre-2025)",
        "validationResults": {
            "full_12m_2023_cal": val_full_res,
            "recent_6m_2023_cal": val_recent6_res,
        },
        "selectedVariant": selected_cqr_name,
        "note": "Variant selected on pre-2025 validation data (2024), not test set.",
    }

    # Step B: Fit quantile models on train <= 2023, calibrate on 2024 windows, evaluate BOTH on test >= 2025
    cqr_tr_mask = years <= 2023
    cqr_cal_full_mask = years == 2024
    cqr_cal_recent6_mask = (years == 2024) & (months >= 7)

    q10_cqr = GradientBoostingRegressor(loss="quantile", alpha=0.10, n_estimators=150, max_depth=4, learning_rate=0.06, random_state=42)
    q90_cqr = GradientBoostingRegressor(loss="quantile", alpha=0.90, n_estimators=150, max_depth=4, learning_rate=0.06, random_state=42)
    q10_cqr.fit(X[cqr_tr_mask], y[cqr_tr_mask])
    q90_cqr.fit(X[cqr_tr_mask], y[cqr_tr_mask])

    cal_full_crops = [crops[i] for i in np.where(cqr_cal_full_mask)[0]]
    cal_rec6_crops = [crops[i] for i in np.where(cqr_cal_recent6_mask)[0]]

    cqr_full_2024 = _evaluate_cqr(q10_cqr, q90_cqr, X[cqr_cal_full_mask], y[cqr_cal_full_mask], cal_full_crops, X_test_t, y_test_t, test_crops)
    cqr_recent_6m = _evaluate_cqr(q10_cqr, q90_cqr, X[cqr_cal_recent6_mask], y[cqr_cal_recent6_mask], cal_rec6_crops, X_test_t, y_test_t, test_crops)
    selected_cqr = cqr_recent_6m if selected_cqr_name == "recent_6m_2024" else cqr_full_2024

    print(f"[Price Model CQR Val 2024] Full 12m -> {val_full_res['empiricalCoveragePct']}% | Recent 6m -> {val_recent6_res['empiricalCoveragePct']}% | Selected: {selected_cqr_name}")
    print(f"[Price Model CQR Test >=2025] Full 2024 -> {cqr_full_2024['empiricalCoveragePct']}% (width Rs.{cqr_full_2024['meanIntervalWidth']}) | Recent 6m -> {cqr_recent_6m['empiricalCoveragePct']}% (width Rs.{cqr_recent_6m['meanIntervalWidth']})")

    # Refit production point + quantile models on full dataset, preserving calibrated q_hat
    prod_model = clone(best_model).fit(X, y)
    prod_q10 = clone(q10_cqr).fit(X, y)
    prod_q90 = clone(q90_cqr).fit(X, y)

    model_dir = os.path.join(BASE_DIR, "app", "models")
    os.makedirs(model_dir, exist_ok=True)
    out_path = os.path.join(model_dir, "price_model.joblib")

    payload = {
        "model": prod_model,
        "q10_model": prod_q10,
        "q90_model": prod_q90,
        "cqr_q_hat": selected_cqr["qHat"],
        "cqr_per_crop_q_hat": selected_cqr["perCropQHat"],
        "cqr_selected_variant": selected_cqr_name,
        "cqr_selection": cqr_selection,
        "cqr_variants": {
            "full_2024": cqr_full_2024,
            "recent_6m_2024": cqr_recent_6m,
        },
        "model_name": best_name,
        "data_source": data_source,
        "crop_encoder": crop_encoder,
        "district_encoder": district_encoder,
        "season_encoder": season_encoder,
        "features": ["crop", "district", "season", "month_sin", "month_cos", "rainfall_mm", "temperature_avg", "year_offset"],
        "temporal_metrics": comparison[best_name],
        "comparison": comparison,
        "random_split_leakage_pct": round(leak_pct, 1),
        "quantile_interval_coverage_pct": selected_cqr["empiricalCoveragePct"],
        "metrics": {
            "r2_score": comparison[best_name]["r2"],
            "mae": comparison[best_name]["mae"],
            "rmse": comparison[best_name]["rmse"],
        },
    }

    joblib.dump(payload, out_path)
    print(f"[Price Model] Saved {best_name} + CQR (q_hat={selected_cqr['qHat']}) to {out_path}")
    return payload


if __name__ == "__main__":
    train_price_model()
