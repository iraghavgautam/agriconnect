import os
import joblib
import numpy as np
from app.services.image_preprocessing import validate_and_load_image, extract_36_features

MODEL_PATH = os.path.join(os.path.dirname(__file__), "vision_ensemble.joblib")
CONFIDENCE_THRESHOLD = 65.0  # Below 65%, flag "needs manual inspection"


class CropVisionEnsemble:
    def __init__(self, model_path: str = MODEL_PATH):
        self.model_path = model_path
        self.payload = None
        self.load_model()

    def load_model(self):
        if not os.path.exists(self.model_path):
            from training.train_vision import train_vision_ensemble
            print("[CropVision] Model not found. Training now...")
            self.payload = train_vision_ensemble()
        else:
            self.payload = joblib.load(self.model_path)
            print("[CropVision] Loaded Neural Ensemble (MLP + Random Forest).")

    def _is_non_crop_image(self, feat_scaled: np.ndarray, metrics: dict) -> tuple[bool, str]:
        """
        Rejects obvious non-crop images (blank/flat, high-blue/greyscale documents,
        or extreme out-of-distribution feature vectors).
        """
        if metrics.get("colorStd", 0.0) < 0.015 and metrics.get("textureLaplacianVar", 0.0) < 0.0005:
            return True, "Blank or flat single-color image detected — please upload a real crop photo."
        if metrics.get("blueHeavyRatio", 0.0) > 0.35:
            return True, "Non-agricultural color profile (sky/blue object/screen) detected."
        if metrics.get("colorfulRatio", 0.0) < 0.12 and metrics.get("textureLaplacianVar", 0.0) > 0.02:
            return True, "Grayscale or document-like image detected — please upload a color crop photo."

        # Out-of-distribution z-score check against training feature scaler
        z_rms = float(np.sqrt(np.mean(feat_scaled ** 2)))
        if z_rms > 4.5:
            return True, "Image does not match agricultural produce characteristics (out-of-distribution)."
        return False, ""

    def predict(self, image_bytes: bytes) -> dict:
        img = validate_and_load_image(image_bytes)
        features, metrics = extract_36_features(img)

        scaler = self.payload["scaler"]
        mlp = self.payload["mlp"]
        rf = self.payload["rf"]
        classes = self.payload["classes"]
        w_mlp, w_rf = self.payload.get("weights", (0.4, 0.6))
        arch_str = f"CropVision Neural Ensemble ({w_mlp}*MLP + {w_rf}*RF)"

        feat_scaled = scaler.transform(features.reshape(1, -1))

        # Non-crop rejection check
        is_non_crop, reject_reason = self._is_non_crop_image(feat_scaled, metrics)
        if is_non_crop:
            return {
                "grade": "B",
                "fullGradeName": "Needs Manual Inspection",
                "confidencePercent": 0.0,
                "isValidCrop": False,
                "needsManualInspection": True,
                "status": "rejected_non_crop",
                "defectsDetected": [reject_reason],
                "metrics": {
                    "totalBlemishPercentage": round(metrics["totalBlemishRatio"] * 100.0, 1),
                    "necroticPercentage": round(metrics["necroticRatio"] * 100.0, 1),
                    "bruisePercentage": round(metrics["bruiseRatio"] * 100.0, 1),
                    "meanSaturation": round(metrics.get("meanSaturation", 0.5) * 100.0, 1),
                    "textureLaplacianVar": round(metrics["textureLaplacianVar"], 4),
                    "gridUniformityVar": round(metrics["gridUniformityVar"], 5),
                    "colorStd": round(metrics["colorStd"], 3),
                    "modelArchitecture": arch_str,
                },
            }

        p_mlp = mlp.predict_proba(feat_scaled)[0]
        p_rf = rf.predict_proba(feat_scaled)[0]
        p_ens = w_mlp * p_mlp + w_rf * p_rf

        pred_idx = int(np.argmax(p_ens))
        grade = classes[pred_idx]
        confidence = float(p_ens[pred_idx]) * 100.0
        needs_manual = confidence < CONFIDENCE_THRESHOLD

        total_blemish_pct = round(metrics["totalBlemishRatio"] * 100.0, 1)
        necrotic_pct = round(metrics["necroticRatio"] * 100.0, 1)
        bruise_pct = round(metrics["bruiseRatio"] * 100.0, 1)
        mean_sat = round(metrics.get("meanSaturation", 0.5) * 100.0, 1)

        defects = []
        if pred_idx == 0:
            grade_clean = "A"
            if total_blemish_pct > 1.5:
                defects.append(f"Minor superficial speckling ({total_blemish_pct}% surface)")
        elif pred_idx == 1:
            grade_clean = "B"
            defects.append(f"Skin blemishes / scarring ({total_blemish_pct}% surface area)")
            if bruise_pct > 5.0:
                defects.append("Surface bruise / mild pigment irregularities")
            if metrics["textureLaplacianVar"] > 0.045:
                defects.append("Moderate skin texture roughness")
        else:
            grade_clean = "C"
            defects.append(f"Significant decay / surface discoloration ({total_blemish_pct}% area)")
            if necrotic_pct > 6.0:
                defects.append(f"Deep necrotic rot spots ({necrotic_pct}% area)")
            if mean_sat < 45.0:
                defects.append("Loss of natural color vibrancy / dull coloration")
            defects.append("Significant surface texture roughness & loss of uniformity")

        if needs_manual:
            defects.insert(0, f"Low model confidence ({round(confidence, 1)}% < {CONFIDENCE_THRESHOLD}%) — needs manual inspection")

        return {
            "grade": grade_clean,
            "fullGradeName": "Needs Manual Inspection" if needs_manual else grade,
            "confidencePercent": round(confidence, 1),
            "isValidCrop": True,
            "needsManualInspection": needs_manual,
            "status": "needs_manual_inspection" if needs_manual else "graded",
            "defectsDetected": defects,
            "metrics": {
                "totalBlemishPercentage": total_blemish_pct,
                "necroticPercentage": necrotic_pct,
                "bruisePercentage": bruise_pct,
                "meanSaturation": mean_sat,
                "textureLaplacianVar": round(metrics["textureLaplacianVar"], 4),
                "gridUniformityVar": round(metrics["gridUniformityVar"], 5),
                "colorStd": round(metrics["colorStd"], 3),
                "modelArchitecture": arch_str,
            },
        }
