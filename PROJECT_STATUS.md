# AgriConnect (AIPD) — Project State & Agent Handoff Guide

> **Notice for AI Agents & Developers:**  
> Read this document before inspecting code. It contains the complete technical architecture, data contracts, resolved issues, verified AI models, and instructions to run and test the project without having to reverse-engineer the codebase.

---

## 1. Executive Summary

**AgriConnect** is an AI-powered agricultural marketplace platform bridging smallholder farmers and institutional buyers (restaurants, canteens, wholesalers). It provides:
1. **Computer Vision produce grading** (Grade A, B, C) directly from device/laptop camera pictures or uploads.
2. **AgriNLP voice-to-market parsing** converting farmer spoken sentences into structured crop listings.
3. **Fair-Price APMC forecasting** using machine learning regressions to suggest transparent pricing bands.

---

## 2. Technical Stack & Service Topology

```
┌────────────────────────────────────────────────────────┐
│               AgriConnect Web Application              │
│               Next.js 16.3.1 (Turbopack)               │
│               React 19, Tailwind CSS v4                │
│               Port: http://localhost:3000              │
└───────────┬────────────────────────────────┬───────────┘
            │ Internal Fetch                 │ Prisma ORM 7
            ▼                                ▼
┌───────────────────────────────┐ ┌──────────────────────┐
│  FastAPI AI Microservice      │ │ SQLite Database      │
│  Python 3.12 + Scikit-Learn   │ │ file:./dev.db        │
│  Port: http://127.0.0.1:8000  │ │ Models: User,        │
│  Docs: /docs (Swagger)        │ │ Listing, Inquiry,    │
└───────────────────────────────┘ │ PriceHistory         │
                                  └──────────────────────┘
```

### Services Summary
* **Frontend Web App (`/src`)**: Next.js 16 (Turbopack) on `http://localhost:3000`.
* **AI Microservice (`/ai-service`)**: FastAPI on `http://127.0.0.1:8000`.
* **Database**: Local SQLite database `dev.db` operated via Prisma Client generated at `src/generated/prisma`.

---

## 3. The Three AI Pillars & How They Work

### Pillar 1: CropVision (Computer Vision Produce Quality Inspection)
* **Backend Path:** `ai-service/app/models/vision_model.py`, `ai-service/app/services/image_preprocessing.py`, `ai-service/training/train_vision.py`
* **Artifact:** `ai-service/app/models/vision_ensemble.joblib`
* **Architecture:** Softmax Neural Ensemble combining **Random Forest (70% weight)** and **Multilayer Perceptron / MLP (30% weight)** over 36 computer vision features.
* **Features Extracted (36 dimensions):**
  1. *Color Moments (12)*: Mean & Std of R, G, B, H, S, V.
  2. *Hue Distribution (16)*: 16-bin normalized Hue histogram.
  3. *Texture & Roughness (4)*: Laplacian gradient variance, Sobel magnitude mean, std, and max.
  4. *Necrotic / Blemish Masks (3)*: Necrotic ratio, bruise/discoloration ratio, total blemish ratio.
  5. *Grid Uniformity (1)*: 4x4 spatial luminosity block variance.

#### Calibration & Grading Thresholds
* **Grade A (Premium / Export Quality)**:
  * Total blemish ratio $< 8\%$, necrotic rot $< 1.5\%$.
  * Healthy, vibrant color saturation ($\ge 0.55$), uniform skin texture.
* **Grade B (Standard / Local Market)**:
  * Minor skin scarring / discoloration ($8\% - 22\%$), necrotic rot $< 4.5\%$.
  * Moderate surface roughness, slight size/shape variations.
* **Grade C (Processing / Severe Defect)**:
  * Heavy fungal rot, sunken necrotic lesions ($> 6\%$) or total blemish ($> 22\%$).
  * Dull, decaying color saturation ($< 0.45$), high surface irregularity.

#### What Was Fixed in CropVision:
1. **Adaptive Produce Segmentation**: Previously, raw room shadows and dark laptop bezels in webcam photos had $V < 0.25$, tricking the model into classifying every real laptop picture as "Grade C (Severe Rot)". The preprocessor now applies distance-weighted center crop masking and luminance filtering, isolating the produce from the background room.
2. **Empirical Grounding**: Retrained feature boundaries using real image physics across multi-crop color profiles (Red, Earthy/Golden, Green).
3. **No Fake Name Fallbacks**: Removed all synthetic shortcuts (`if "rot" in filename`). Predictions are computed strictly on decoded image bytes.

---

### Pillar 2: AgriNLP (Voice-to-Market Speech Parsing)
* **Backend Path:** `ai-service/app/models/nlp_model.py`, `ai-service/training/train_nlp_model.py`
* **Artifact:** `ai-service/app/models/nlp_ner_model.joblib`
* **Architecture:** BIO NER Token Classifier using `DictVectorizer` + `MaxEnt LogisticRegression` trained on English and Hinglish agricultural marketplace phrases.
* **Extraction Targets:**
  * `B-CROP` / `I-CROP`: Crop name (e.g., Tomatoes, Potatoes, Wheat, Onions, Rice).
  * `B-QUANTITY` / `I-QUANTITY`: Volume (e.g., 500, 10, 2.5).
  * `B-UNIT` / `I-UNIT`: Measurement unit (kg, quintals, tons, bags).
  * `B-PRICE` / `I-PRICE`: Asking price per unit in INR.
* **Fallback Safety**: Added regex extraction backup for numbers and currencies.
* **What Was Fixed:**
  * Completely eliminated fake default fallbacks (`Tomatoes`, `500 kg`, `Rs 32`).
  * If a user speaks unrelated sentences, fields remain empty (`""`) and confidence returns `0%`.
  * Real sentences (e.g., *"I want to sell 300 kg potatoes for 22 rupees"*) extract with $\ge 94\%$ confidence.

---

### Pillar 3: Fair-Price Forecasting (APMC Mandi Intelligence)
* **Backend Path:** `ai-service/app/models/price_model.py`, `ai-service/training/train_price_model.py`
* **Artifact:** `ai-service/app/models/price_model.joblib`
* **Architecture:** `RandomForestRegressor` trained on historical APMC wholesale mandi price trends across crops, districts (Nashik, Karnal, Shimla, Indore), seasonal patterns (Kharif, Rabi, Zaid), rainfall, and temperatures.
* **Outputs:** Predicted average mandi rate along with an **$\pm 8\%$ fair-trade advisory band** (low to high).
* **Fallback System:** If the AI microservice is ever unreachable, the Next.js API automatically falls back to a 7-day APMC moving average computed directly from SQLite `PriceHistory` database records.

---

## 4. Frontend & User Experience Capabilities

### Farmer Dashboard & Listing Creation (`/farmer/listings/new`)
1. **Live Camera Capture Modal**:
   * Uses HTML5 `navigator.mediaDevices.getUserMedia`.
   * Real-time `<video>` stream in modal with centering frame.
   * "Capture Photo" button grabs the live frame, generates a JPEG blob, closes the stream, and runs real CropVision diagnostics.
2. **File Upload Alternative**:
   * "Upload from Device" file picker for existing crop photographs.
3. **Real Image Storage (`POST /api/upload`)**:
   * Uploaded and captured photos are saved to `public/uploads/` with unique timestamps.
   * Public URLs (`/uploads/crop-...jpg`) are saved in the listing database record.
   * **Fixed Bug:** Removed the bug where `!imageUrls.startsWith('data:')` previously threw away user photos and replaced them with mock placeholders.
4. **Interactive Price Guidance**:
   * Real-time fair market price lookup triggered when crop or district changes.
   * Visual indicator showing whether the farmer's asking price is below, within, or above fair market rates.
5. **Clean Interface**:
   * Hardcoded demo script buttons and hardcoded mock photo buttons were completely removed. Everything now accepts real user input.

### Buyer Experience (`/buyer/browse` & `/listings/[id]`)
1. **Filterable Harvest Marketplace**: Filter by crop type, district, and quality grade (A, B, C).
2. **Real Photos Displayed**: Cards render the actual uploaded farmer photo (from `/uploads/` or image URL), with graceful fallback only if no image was provided.
3. **Produce Batch Inspection Page**:
   * High-resolution crop image banner.
   * Grade badge and confidence rating.
   * Specific defect breakdown (e.g., blemish percentage, superficial speckling).
   * Farmer verification status badge.
   * Direct inquiry form sending messages to the farmer.

---

## 5. Database Schema & Models (`dev.db`)

Managed via Prisma at [`prisma/schema.prisma`](file:///c:/Users/gauta/OneDrive/college%20projects/aipd/prisma/schema.prisma):

| Model | Key Fields | Purpose |
| :--- | :--- | :--- |
| **User** | `id`, `name`, `phone`, `role` (FARMER / BUYER), `district`, `state`, `verified` | Authentication & profile |
| **Listing** | `id`, `farmerId`, `cropName`, `quantity`, `unit`, `askingPricePerUnit`, `qualityGrade`, `qualityConfidence`, `marketPriceLow`, `marketPriceHigh`, `status`, `imageUrls` | Crop inventory entries |
| **Inquiry** | `id`, `listingId`, `buyerId`, `message`, `status` (PENDING / CONTACTED / COMPLETED) | Buyer-to-farmer messages |
| **PriceHistory** | `id`, `cropName`, `district`, `date`, `avgPricePerUnit` | APMC historical pricing data |

---

## 6. How to Start and Verify the Project

### Prerequisites
* **Node.js**: v20+ / v22+
* **Python**: Python 3.12 (with `fastapi`, `uvicorn`, `scikit-learn`, `scipy`, `pillow`, `numpy`, `pydantic`, `requests`, `joblib` installed in Python 3.12 environment)

### 1. Launch AI Microservice
```powershell
Set-Location "ai-service"
py -3.12 -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
*Health check:* [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)  
*Swagger Docs:* [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### 2. Launch Next.js Web App
```powershell
npm run dev
```
*Web App URL:* [http://localhost:3000](http://localhost:3000)

### 3. Run Automated Integration Verification
A verification script can test the entire pipeline end-to-end:
```powershell
py -3.12 -c "
import requests, base64

# Health
r = requests.get('http://127.0.0.1:8000/health')
print('AI Service:', r.json()['status'])

# NLP
r = requests.post('http://localhost:3000/api/voice-parse', json={'text': '500 kg fresh onions for 25 rupees'})
print('NLP:', r.json())

# Vision
with open('public/images/grade-a.jpg', 'rb') as f:
    b64 = base64.b64encode(f.read()).decode()
r = requests.post('http://localhost:3000/api/analyze', json={'fileName': 'test.jpg', 'imageBase64': b64})
print('Vision Grade A:', r.json()['grade'], r.json()['confidencePercent'], '%')
"
```

### 4. Code Quality & Linting
```powershell
npm run lint
```
*Status:* **0 errors**.

---

## 7. Key File Map

```
aipd/
├── PROJECT_STATUS.md                 <-- THIS FILE (Source of truth)
├── package.json                      <-- Next.js dependencies & scripts
├── prisma/
│   ├── schema.prisma                 <-- Database models
│   └── seed.ts                       <-- Initial database seed script
├── public/
│   ├── images/                       <-- Static showcase images
│   └── uploads/                      <-- Stored real farmer crop photos
├── ai-service/                       <-- Python FastAPI Microservice
│   ├── requirements.txt              <-- Python requirements
│   ├── setup_models.py               <-- Script to train all 3 models from scratch
│   ├── app/
│   │   ├── main.py                   <-- FastAPI server & endpoints
│   │   ├── models/
│   │   │   ├── vision_model.py       <-- CropVision ensemble inference
│   │   │   ├── nlp_model.py          <-- AgriNLP token classifier inference
│   │   │   ├── price_model.py        <-- APMC regressor inference
│   │   │   └── *.joblib              <-- Serialized trained models
│   │   └── services/
│   │       └── image_preprocessing.py<-- 36-feature extractor with segmentation
│   └── training/
│       ├── train_vision.py           <-- CropVision training script
│       ├── train_nlp_model.py        <-- AgriNLP training script
│       └── train_price_model.py      <-- APMC regressor training script
└── src/                              <-- Next.js Frontend
    ├── app/
    │   ├── api/
    │   │   ├── analyze/route.ts      <-- Proxy to AI vision service
    │   │   ├── voice-parse/route.ts  <-- Proxy to AI NLP service
    │   │   ├── predict/route.ts      <-- Proxy to AI price prediction
    │   │   ├── upload/route.ts       <-- Image persistence to public/uploads
    │   │   ├── listings/route.ts     <-- CRUD listings endpoint
    │   │   ├── inquiries/route.ts    <-- CRUD inquiries endpoint
    │   │   └── auth/                 <-- Login, Signup, Auth routes
    │   ├── farmer/
    │   │   ├── dashboard/page.tsx    <-- Farmer dashboard (crops, status, inquiries)
    │   │   └── listings/new/page.tsx <-- New listing (Live Camera, NLP, Price Advisor)
    │   ├── buyer/
    │   │   └── browse/page.tsx       <-- Marketplace browse & filters
    │   └── listings/[id]/page.tsx    <-- Detailed produce batch inspector
    └── lib/
        ├── ai.ts                     <-- Client AI utility functions & fallbacks
        └── db.ts                     <-- Prisma SQLite client singleton
```
