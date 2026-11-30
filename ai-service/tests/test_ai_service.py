import io
import os
import sys
import pytest
from PIL import Image
from fastapi.testclient import TestClient

AI_SERVICE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, AI_SERVICE_DIR)

from app.main import app

client = TestClient(app)


def test_health_endpoint():
    with TestClient(app) as c:
        res = c.get("/health")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "online"
        assert data["modelsLoaded"]["vision"] is True
        assert data["modelsLoaded"]["nlp"] is True
        assert data["modelsLoaded"]["price"] is True


def test_vision_valid_crop_and_noncrop_rejection():
    with TestClient(app) as c:
        # Valid crop image
        img_path = os.path.join(AI_SERVICE_DIR, "..", "public", "images", "mock-tomatoes.jpg")
        with open(img_path, "rb") as f:
            res = c.post("/api/vision/predict", files={"file": ("tomato.jpg", f, "image/jpeg")})
        assert res.status_code == 200
        data = res.json()
        assert data["grade"] in ("A", "B", "C")
        assert data["isValidCrop"] is True

        # Non-crop blank white image
        blank = Image.new("RGB", (224, 224), (250, 250, 250))
        buf = io.BytesIO()
        blank.save(buf, format="JPEG")
        buf.seek(0)
        res_blank = c.post("/api/vision/predict", files={"file": ("blank.jpg", buf, "image/jpeg")})
        assert res_blank.status_code == 200
        assert res_blank.json()["isValidCrop"] is False
        assert res_blank.json()["status"] == "rejected_non_crop"


def test_nlp_english_and_hinglish():
    with TestClient(app) as c:
        r1 = c.post("/api/nlp/analyze", json={"text": "I have 500 kg fresh tomatoes for 32 rupees"})
        assert r1.status_code == 200
        d1 = r1.json()
        assert d1["cropName"] == "Tomatoes"
        assert d1["quantity"] == "500"
        assert d1["unit"] == "kg"
        assert d1["askingPrice"] == "32"

        r2 = c.post("/api/nlp/analyze", json={"text": "paanch quintal tamatar pachees rupaye kilo"})
        assert r2.status_code == 200
        d2 = r2.json()
        assert d2["cropName"] == "Tomatoes"
        assert d2["quantity"] == "5"
        assert d2["unit"] == "quintals"
        assert float(d2["askingPrice"]) == 2500.0


def test_price_all_crops_districts_seasons():
    crops = ["Tomatoes", "Wheat", "Rice", "Potatoes", "Onions"]
    districts = ["Nashik", "Karnal", "Shimla", "Indore"]
    months = [1, 4, 8]  # Rabi, Zaid, Kharif
    with TestClient(app) as c:
        for crop in crops:
            for dist in districts:
                for m in months:
                    r = c.post("/api/price/predict", json={"crop": crop, "district": dist, "month": m, "year": 2026})
                    assert r.status_code == 200
                    d = r.json()
                    assert d["predictedPrice"] > 0
                    assert 0 < d["low"] <= d["high"]
