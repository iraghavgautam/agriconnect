# AgriConnect Website & API Audit Report

**Audit Date:** 2026-11-29  
**Scope:** Next.js 16 App Router UI (all 9 pages), 14 API route handlers, authentication & authorization, form validation, image uploads, and AI-service ON/OFF fallback behavior.

---

## Findings & Remediation Table

| # | Issue | Severity | File | Status |
|---|-------|----------|------|--------|
| 1 | **Insecure `localStorage` auth session** — session stored in `localStorage` (`agriconnect_user`) and trusted blindly by client & APIs | Critical | `src/context/AuthContext.tsx`, `src/lib/auth.ts` | **Fixed** (replaced with HMAC-SHA256 signed `httpOnly` cookie `agriconnect_session` + `/api/auth/me` & `/api/auth/logout`) |
| 2 | **Missing server-side ownership enforcement on `PATCH`/`DELETE /api/listings/[id]`** — omitting `farmerId` allowed any caller to edit/delete any listing; `farmerId` was trusted from body/query | Critical | `src/app/api/listings/[id]/route.ts` | **Fixed** (enforces `getSession()`, `role === 'FARMER'`, and `existing.farmerId === session.userId`; returns 401/403) |
| 3 | **Unauthenticated PII leak on `GET /api/inquiries`** — calling without query params returned all inquiries with buyer/farmer phone numbers | High | `src/app/api/inquiries/route.ts` | **Fixed** (requires `getSession()`; scopes results to `session.userId` by role) |
| 4 | **Missing ownership check & 500 crash on `PATCH /api/inquiries`** — did not verify listing ownership; nonexistent `inquiryId` threw Prisma error returning `500` instead of `404` | High | `src/app/api/inquiries/route.ts` | **Fixed** (verifies `existing.listing.farmerId === session.userId`; returns `404` when not found) |
| 5 | **Unauthenticated & unvalidated `POST /api/upload`** — accepted arbitrary extensions (`.html`, `.svg`, `.exe`), had no size limit, and lacked auth | High | `src/app/api/upload/route.ts` | **Fixed** (requires auth, allowlists `jpg`/`jpeg`/`png`/`webp`, enforces 5 MB max size, uses random hex filename + path-traversal guard) |
| 6 | **Spoofable `farmerId` / `buyerId` on `POST /api/listings` and `POST /api/inquiries`** | High | `src/app/api/listings/route.ts`, `src/app/api/inquiries/route.ts` | **Fixed** (derives `farmerId`/`buyerId` exclusively from verified server-side session) |
| 7 | **Sign Out redirect race condition** — clicking Sign Out on protected dashboards cleared `user` before `router.push('/')`, causing `useEffect` to redirect to `/login` instead of `/` | Medium | `src/context/AuthContext.tsx` | **Fixed** (`logout()` calls `/api/auth/logout` and navigates via `window.location.href = '/'`) |
| 8 | **Missing `Indore` in Buyer Browse District filter** — `Indore` is seeded in DB and supported by Price Predictor, but missing from `/buyer/browse` dropdown | Medium | `src/app/buyer/browse/page.tsx` | **Fixed** (added `'Indore'` to `districtsList`) |
| 9 | **Farmer could access `/buyer/browse`** — no role redirect for Farmer on buyer browse page | Medium | `src/app/buyer/browse/page.tsx` | **Fixed** (redirects `FARMER` to `/farmer/dashboard`) |
| 10 | **Client phone validation allowed >10 digits** (`cleanPhone.length < 10` instead of exact 10-digit `/^[6-9]\d{9}$/`) | Medium | `src/app/login/page.tsx`, `src/app/signup/page.tsx` | **Fixed** (enforces exact `/^[6-9]\d{9}$/` on client & server) |
| 11 | **Silent upload failure fallback** — `/farmer/listings/new` silently fell back to storing raw base64 in SQLite if `/api/upload` failed | Medium | `src/app/farmer/listings/new/page.tsx` | **Fixed** (displays error and aborts publish if `/api/upload` fails) |
| 12 | **Lack of schema validation (`zod`) across API routes** | Medium | `src/app/api/**/route.ts` | **Fixed** (added `zod` schemas on all mutation & query routes) |
| 13 | **Pre-trained `.joblib` models crashed FastAPI on startup** (`ValueError: MT19937 is not a known BitGenerator module` due to sklearn 1.6.1 vs 1.9.1) | High | `ai-service/app/models/*.joblib` | **Fixed** (retrained and re-serialized models in current environment) |
| 14 | **Inconsistent/hardcoded AI metrics & ensemble weights in UI/About page** (`0.6*MLP + 0.4*RF` vs `0.3*MLP + 0.7*RF`; About page hardcoded `R² ≈ 98.9%, MAE ≈ ₹0.84` vs `0.9789 / ₹1.37`) | Medium | `src/app/about/page.tsx`, `src/lib/ai.ts`, `ai-service/app/models/vision_model.py` | **Fixed** (consistent `0.4*MLP + 0.6*RF` weights; `/about` fetches live `/api/metrics` from `evaluation_report.json`) |
| 15 | **Demo OTP `123456` hardcoded in client UI** | Medium | `src/app/login/page.tsx`, `src/app/api/auth/otp/route.ts` | **Fixed** (moved to `/api/auth/otp` gated by `DEMO_OTP_ENABLED` / `NODE_ENV !== 'production'`) |
| 16 | **`<img>` elements instead of `next/image`** (10 ESLint warnings) | Low | `src/app/**/*.tsx` | **Open (non-blocking warnings)** |

---

## Pages & Buttons Verified (Playwright Chromium — AI Service ON & OFF)

- `/` (Landing): EN/HI language toggle, nav links (`/about`, `/buyer/browse`, `/login`), Farmer/Buyer Portal CTAs, marquee, 375px mobile viewport (no horizontal overflow).
- `/about`: Renders architecture & technology statement, back link works.
- `/signup`: Rejects empty fields, invalid phones (`123`), and duplicate phones (`9876543210` → 409).
- `/login`: Rejects invalid/unregistered phones, verifies OTP, redirects Farmer → `/farmer/dashboard` and Buyer → `/buyer/dashboard`.
- `/farmer/dashboard`: Stats cards, Mark as Sold / Reactivate, Delete, Sign Out (redirects cleanly to `/`), inquiry status buttons (`Mark Contacted`, `Complete Deal`), `Call Buyer`, `List New Crop`.
- `/farmer/listings/new`: 3-step wizard — Step 1 blocks negative/zero quantity, Step 2 uploads & runs CropVision (and shows offline advisory fallback when AI service is OFF), Step 3 shows Fair-Price `Live ML` badge when AI service is ON and `DB Moving Avg` fallback badge when AI service is OFF.
- `/buyer/browse`: All 3 filters (Crop, District including Indore, Grade) + `Inspect Produce` link; blocks Farmers via redirect.
- `/buyer/dashboard`: Stats, inquiry list, `View Listing`, `Call Farmer`, `Sign Out`.
- `/listings/[id]`: Verified all 4 states — Owner Farmer (`Listing Management`), Non-owner Farmer (inquiry blocked message), Buyer (inquiry form), Logged out (`Access Restricted`).
