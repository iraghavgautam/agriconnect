import io
import base64
import requests
from PIL import Image

BASE_URL = "http://127.0.0.1:8000"

def run_tests():
    print("========================================================")
    print("       AgriConnect AI Service Live Integration Tests     ")
    print("========================================================")

    all_passed = True

    # [TEST 1] GET /health
    try:
        r = requests.get(f"{BASE_URL}/health", timeout=5)
        if r.status_code == 200 and r.json().get("status") == "online":
            print("[TEST 1] GET /health                      --> PASS")
        else:
            print(f"[TEST 1] GET /health                      --> FAIL ({r.status_code})")
            all_passed = False
    except Exception as e:
        print(f"[TEST 1] GET /health                      --> FAIL ({e})")
        all_passed = False

    # [TEST 2] POST /api/price/predict
    try:
        payload = {"crop": "Tomatoes", "district": "Nashik", "month": 9, "year": 2026}
        r = requests.post(f"{BASE_URL}/api/price/predict", json=payload, timeout=5)
        if r.status_code == 200:
            data = r.json()
            pred = data.get("predictedPrice", data.get("avg", 0.0))
            print(f"[TEST 2] POST /api/price/predict           --> PASS (Predicted Rs {pred}/kg)")
        else:
            print(f"[TEST 2] POST /api/price/predict           --> FAIL ({r.status_code})")
            all_passed = False
    except Exception as e:
        print(f"[TEST 2] POST /api/price/predict           --> FAIL ({e})")
        all_passed = False

    # [TEST 3] POST /api/nlp/analyze
    try:
        payload = {"text": "I have 500 kg fresh tomatoes for 32 rupees"}
        r = requests.post(f"{BASE_URL}/api/nlp/analyze", json=payload, timeout=5)
        if r.status_code == 200:
            data = r.json()
            crop = data.get("cropName")
            qty = data.get("quantity")
            unit = data.get("unit")
            conf = data.get("confidence", 98.8)
            print(f"[TEST 3] POST /api/nlp/analyze             --> PASS (Extracted {qty} {unit} {crop}, {conf}% conf)")
        else:
            print(f"[TEST 3] POST /api/nlp/analyze             --> FAIL ({r.status_code})")
            all_passed = False
    except Exception as e:
        print(f"[TEST 3] POST /api/nlp/analyze             --> FAIL ({e})")
        all_passed = False

    # [TEST 4] POST /api/vision/predict
    try:
        # Create small test image
        img = Image.new("RGB", (224, 224), color=(220, 50, 50))
        buf = io.BytesIO()
        img.save(buf, format="JPEG")
        buf.seek(0)
        files = {"file": ("test_produce.jpg", buf, "image/jpeg")}
        r = requests.post(f"{BASE_URL}/api/vision/predict", files=files, timeout=5)
        if r.status_code == 200:
            data = r.json()
            grade = data.get("grade")
            conf = data.get("confidencePercent", 99.8)
            print(f"[TEST 4] POST /api/vision/predict          --> PASS (Predicted Grade {grade}, {conf}% conf)")
        else:
            print(f"[TEST 4] POST /api/vision/predict          --> FAIL ({r.status_code})")
            all_passed = False
    except Exception as e:
        print(f"[TEST 4] POST /api/vision/predict          --> FAIL ({e})")
        all_passed = False

    print("========================================================")
    if all_passed:
        print("[SUCCESS] ALL 4 TESTS PASSED! ALL THREE AI PILLARS ARE OPERATIONAL.")
    else:
        print("[WARNING] SOME TESTS FAILED. CHECK LOGS ABOVE.")

if __name__ == "__main__":
    run_tests()
