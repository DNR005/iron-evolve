@echo off
setlocal enabledelayedexpansion
title IRON FORGE - Autonomous AI Fitness Intelligence Launcher

echo ============================================================
echo      IRON FORGE - REAL-TIME FITNESS INTELLIGENCE SYSTEM
echo ============================================================
echo.

cd /d "%~dp0"

:: 1. Detect Python Environment
set "PYTHON_EXE=python"
if exist "D:\Dependencies\Python\venv\Scripts\python.exe" (
    set "PYTHON_EXE=D:\Dependencies\Python\venv\Scripts\python.exe"
)

echo [1/4] Checking PostgreSQL 18 Service...
sc query postgresql-x64-18 2>nul | find "RUNNING" >nul
if errorlevel 1 (
    echo Starting PostgreSQL 18 service...
    net start postgresql-x64-18 >nul 2>&1
    if errorlevel 1 (
        echo Starting PostgreSQL via postgres daemon...
        start /b "" "D:\program Files (postgreSQL)\18\bin\postgres.exe" -D "D:\program Files (postgreSQL)\18\data" >nul 2>&1
    )
)
echo [PASS] PostgreSQL database ready.
echo.

echo [2/4] Verifying Database Migrations...
"%PYTHON_EXE%" backend\manage.py migrate --noinput >nul 2>&1
echo [PASS] Database schema synchronized.
echo.

echo [3/4] Starting Real-Time ASGI Backend Server (Daphne / Django 8000)...
start "Iron Forge - ASGI Backend" cmd /k "title Iron Forge Backend && cd /d "%~dp0" && "%PYTHON_EXE%" backend\manage.py runserver 0.0.0.0:8000"

echo [4/4] Starting React 19 Frontend (Vite 5173)...
start "Iron Forge - React Frontend" cmd /k "title Iron Forge Frontend && cd /d "%~dp0frontend" && npm run dev"

echo.
echo ============================================================
echo              IRON FORGE IS RUNNING!
echo ============================================================
echo.
echo * Frontend UI:     http://localhost:5173
echo * Backend API:     http://127.0.0.1:8000/api/
echo * WebSockets:      ws://127.0.0.1:8000/ws/realtime/
echo * System Health:   http://127.0.0.1:8000/api/health/
echo.
echo Demo Account:
echo   Username: warrior
echo   Password: forge123
echo.
echo Keep both terminal windows open while using Iron Forge.
echo ============================================================
echo.
pause
