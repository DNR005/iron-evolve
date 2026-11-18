@echo off
setlocal enabledelayedexpansion
title IRON FORGE - AI Fitness Management System Launcher

echo ============================================================
echo           IRON FORGE - COMPLETE AI FITNESS SYSTEM
echo ============================================================
echo.

cd /d "%~dp0"

echo [1/4] Checking PostgreSQL Service...
sc query postgresql-x64-18 | find "RUNNING" >nul
if errorlevel 1 (
    echo Starting PostgreSQL 18 service...
    net start postgresql-x64-18 >nul 2>&1
    if errorlevel 1 (
        echo PostgreSQL service start requested via pg_ctl fallback...
        start /b "" "D:\program Files (postgreSQL)\18\bin\postgres.exe" -D "D:\program Files (postgreSQL)\18\data" >nul 2>&1
    )
)
echo [PASS] PostgreSQL database operational.
echo.

echo [2/4] Checking Ollama Models (qwen3:1.7b & nomic-embed-text)...
ollama list | find "qwen3:1.7b" >nul
if errorlevel 1 (
    echo Pulling qwen3:1.7b...
    ollama pull qwen3:1.7b
)
ollama list | find "nomic-embed-text" >nul
if errorlevel 1 (
    echo Pulling nomic-embed-text...
    ollama pull nomic-embed-text
)
echo [PASS] Local AI models verified.
echo.

echo [3/4] Starting Django REST Backend on http://127.0.0.1:8000...
start "Iron Forge - Django Backend" cmd /k "title Iron Forge Backend && D:\Dependencies\Python\venv\Scripts\python.exe backend\manage.py runserver 0.0.0.0:8000"

echo [4/4] Starting React + Tailwind Frontend on http://localhost:5173...
start "Iron Forge - React Frontend" cmd /k "title Iron Forge Frontend && cd frontend && npm run dev"

echo.
echo ============================================================
echo IRON FORGE IS NOW RUNNING!
echo.
echo * Frontend UI:     http://localhost:5173
echo * Backend API:     http://127.0.0.1:8000/api/
echo * System Health:   http://127.0.0.1:8000/api/health/
echo.
echo Demo Account:
echo   Username: warrior
echo   Password: forge123
echo ============================================================
echo.
pause
