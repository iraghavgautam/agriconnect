@echo off
echo ========================================================
echo   Starting AgriConnect AI Microservice (ai-service)
echo   - Framework: FastAPI + Scikit-Learn + SciPy + Pillow
echo   - Endpoints: http://127.0.0.1:8000
echo   - Docs / Swagger: http://127.0.0.1:8000/docs
echo ========================================================

cd /d "%~dp0ai-service"

echo Setting up models if needed...
python setup_models.py

echo Starting FastAPI server on port 8000...
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
