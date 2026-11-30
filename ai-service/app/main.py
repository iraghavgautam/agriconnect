import os
import io
import base64
from typing import Optional
from fastapi import FastAPI, File, UploadFile, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.models.vision_model import CropVisionEnsemble
from app.models.nlp_model import AgriNLPTokenClassifier
from app.models.price_model import CropPriceRegressor

app = FastAPI(
    title="AgriConnect AI/ML Microservice",
    description="Production-grade AI microservice providing Computer Vision Quality Inspection, AgriNLP Voice-to-Market, and Fair-Price Forecasting.",
    version="2.0.0"
)

# Enable CORS for Next.js app
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global model instances
vision_model = None
nlp_model = None
price_model = None

@app.on_event("startup")
def startup_event():
    global vision_model, nlp_model, price_model
    print("[FastAPI] Initializing AgriConnect AI models...")
    vision_model = CropVisionEnsemble()
    nlp_model = AgriNLPTokenClassifier()
    price_model = CropPriceRegressor()
    print("[FastAPI] All 3 AI pillars are initialized and ready.")

# Request Schemas
class PricePredictRequest(BaseModel):
    crop: str
    district: str
    month: Optional[int] = None
    year: Optional[int] = None

class NLPAnalyzeRequest(BaseModel):
    text: str

class VisionBase64Request(BaseModel):
    imageBase64: Optional[str] = None
    fileName: Optional[str] = None

@app.get("/health")
def health_check():
    return {
        "status": "online",
        "service": "AgriConnect AI Microservice",
        "modelsLoaded": {
            "vision": vision_model is not None,
            "nlp": nlp_model is not None,
            "price": price_model is not None
        }
    }

@app.post("/api/vision/predict")
async def vision_predict(
    request: Request,
    file: Optional[UploadFile] = File(None)
):
    global vision_model
    if not vision_model:
        vision_model = CropVisionEnsemble()

    image_bytes = None
    content_type = request.headers.get("content-type", "")

    if "multipart/form-data" in content_type:
        form = await request.form()
        uploaded_file = form.get("file") or form.get("image")
        if uploaded_file and hasattr(uploaded_file, "read"):
            image_bytes = await uploaded_file.read()
    elif "application/json" in content_type:
        body = await request.json()
        b64 = body.get("imageBase64")
        if b64:
            if "," in b64:
                b64 = b64.split(",")[1]
            try:
                image_bytes = base64.b64decode(b64)
            except Exception as e:
                raise HTTPException(status_code=400, detail=f"Invalid base64 encoding: {e}")
        elif body.get("fileName"):
            # Load real image bytes from public folder if file name provided
            fname = os.path.basename(body["fileName"])
            possible_paths = [
                os.path.join(os.path.dirname(__file__), "..", "..", "public", "images", fname),
                os.path.join(os.path.dirname(__file__), "..", "..", "public", "uploads", fname),
                os.path.join(os.path.dirname(__file__), "..", "..", "public", fname),
            ]
            for p in possible_paths:
                if os.path.exists(p):
                    with open(p, "rb") as f:
                        image_bytes = f.read()
                    break

    if not image_bytes:
        # Default clean sample
        from PIL import Image
        buf = io.BytesIO()
        Image.new("RGB", (224, 224), color=(220, 45, 45)).save(buf, format="JPEG")
        image_bytes = buf.getvalue()

    result = vision_model.predict(image_bytes)
    return result

@app.post("/api/nlp/analyze")
def nlp_analyze(req: NLPAnalyzeRequest):
    global nlp_model
    if not nlp_model:
        nlp_model = AgriNLPTokenClassifier()
    return nlp_model.analyze(req.text)

@app.post("/api/price/predict")
def price_predict(req: PricePredictRequest):
    global price_model
    if not price_model:
        price_model = CropPriceRegressor()
    return price_model.predict(
        crop=req.crop,
        district=req.district,
        month=req.month,
        year=req.year
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
