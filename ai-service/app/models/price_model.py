import os
import math
import datetime
import joblib
import numpy as np

MODEL_PATH = os.path.join(os.path.dirname(__file__), "price_model.joblib")


class CropPriceRegressor:
    def __init__(self, model_path: str = MODEL_PATH):
        self.model_path = model_path
        self.payload = None
        self.load_model()

    def load_model(self):
        if not os.path.exists(self.model_path):
            from training.train_price_model import train_price_model
            print("[Price Model] Model artifact not found. Training now...")
            self.payload = train_price_model()
        else:
            self.payload = joblib.load(self.model_path)
            print(f"[Price Model] Loaded {self.payload.get('model_name', 'PriceRegressor')}.")

    def predict(self, crop: str, district: str, month: int = None, year: int = None) -> dict:
        today = datetime.date.today()
        month = month or today.month
        year = year or today.year

        crop_encoder = self.payload["crop_encoder"]
        district_encoder = self.payload["district_encoder"]
        season_encoder = self.payload["season_encoder"]
        model = self.payload["model"]
        q10_model = self.payload.get("q10_model")
        q90_model = self.payload.get("q90_model")
        per_crop_q = self.payload.get("cqr_per_crop_q_hat") or {}

        norm_crop = crop.strip().title()
        if norm_crop.startswith("Tomato"):
            norm_crop = "Tomatoes"
        elif norm_crop.startswith("Potato"):
            norm_crop = "Potatoes"
        elif norm_crop.startswith("Onion"):
            norm_crop = "Onions"

        norm_district = district.strip().title()

        known_crops = list(crop_encoder.classes_)
        known_districts = list(district_encoder.classes_)

        if norm_crop not in known_crops:
            norm_crop = known_crops[0] if known_crops else "Tomatoes"
        if norm_district not in known_districts:
            norm_district = known_districts[0] if known_districts else "Nashik"

        if 6 <= month <= 10:
            season = "Kharif"
            rain, temp = 220.0, 29.5
        elif month in [11, 12, 1, 2, 3]:
            season = "Rabi"
            rain, temp = 18.0, 19.5
        else:
            season = "Zaid"
            rain, temp = 35.0, 36.5

        c_val = crop_encoder.transform([norm_crop])[0]
        d_val = district_encoder.transform([norm_district])[0]
        s_val = season_encoder.transform([season])[0]

        m_sin = math.sin(2 * math.pi * month / 12.0)
        m_cos = math.cos(2 * math.pi * month / 12.0)
        yr_offset = float(year - 2020)

        feat = np.array([[c_val, d_val, s_val, m_sin, m_cos, rain, temp, yr_offset]], dtype=np.float32)
        pred_price = max(1.0, round(float(model.predict(feat)[0]), 1))

        cqr_q_hat = float(per_crop_q.get(norm_crop, self.payload.get("cqr_q_hat", 0.0)))
        if q10_model is not None and q90_model is not None:
            low_bound = max(1.0, round(float(q10_model.predict(feat)[0]) - cqr_q_hat, 1))
            high_bound = max(low_bound + 0.5, round(float(q90_model.predict(feat)[0]) + cqr_q_hat, 1))
            interval_type = f"Conformalized Quantile Regression (nominal 80%, observed {self.payload.get('quantile_interval_coverage_pct', 'N/A')}%)"
        else:
            low_bound = round(0.92 * pred_price, 1)
            high_bound = round(1.08 * pred_price, 1)
            interval_type = "±8% Fallback Band"

        metrics = self.payload.get("metrics", {})
        model_name = self.payload.get("model_name", "CropPriceRegressor")

        return {
            "crop": norm_crop,
            "district": norm_district,
            "month": month,
            "year": year,
            "season": season,
            "predictedPrice": pred_price,
            "avg": pred_price,
            "low": low_bound,
            "high": high_bound,
            "currency": "INR",
            "intervalType": interval_type,
            "modelName": f"{model_name} (APMC Mandi Predictor)",
            "metrics": metrics,
        }
