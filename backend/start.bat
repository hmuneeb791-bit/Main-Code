@echo off
echo Starting AI Social Media SaaS Backend...
cd /d "%~dp0"
if not exist .env (
    echo No .env file found. Copying from .env.example...
    copy .env.example .env
    echo Please edit .env with your configuration, then rerun this script.
    pause
    exit /b 1
)
if not exist venv (
    echo Creating virtual environment...
    python -m venv venv
)
call venv\Scripts\activate
echo Installing dependencies...
pip install -r requirements.txt -q
echo.
echo Starting FastAPI server on http://localhost:8000
echo API Docs: http://localhost:8000/docs
echo.
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
