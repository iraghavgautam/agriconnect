@echo off
echo ========================================================
echo   Starting AgriConnect Machine Learning Microservice
echo   - Framework: FastAPI + Scikit-Learn + Pillow CV
echo   - Endpoints: http://127.0.0.1:8000
echo   - Docs / Swagger: http://127.0.0.1:8000/docs
echo ========================================================

cd /d "%~dp0ml_service"

echo Checking and installing Python dependencies...
python -m pip install -r requirements.txt

echo Starting FastAPI server on port 8000...
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
