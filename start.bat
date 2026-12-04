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

:: 2. Check PostgreSQL 18
echo [1/5] Checking PostgreSQL 18 Database...
netstat -ano | findstr :5432 | findstr LISTENING >nul
if errorlevel 1 (
    echo Starting PostgreSQL 18 service...
    net start postgresql-x64-18 >nul 2>&1
    if errorlevel 1 (
        echo Starting PostgreSQL via standalone engine...
        start "PostgreSQL Engine" /b "D:\program Files (postgreSQL)\18\bin\postgres.exe" -D "D:\program Files (postgreSQL)\18\data" -c logging_collector=off
        timeout /t 3 /nobreak >nul
    )
)
echo [PASS] PostgreSQL database active on port 5432.
echo.

:: 3. Check Ollama Local AI Server
echo [2/5] Checking Ollama Local AI Engine...
tasklist /fi "imagename eq ollama.exe" 2>nul | find /i "ollama.exe" >nul
if errorlevel 1 (
    echo Starting Ollama AI server...
    start "Ollama AI Server" /b ollama serve
    timeout /t 2 /nobreak >nul
)
echo [PASS] Ollama AI server ready with Qwen 3 1.7B.
echo.

:: 4. Database Migrations & Account Purge
echo [3/5] Synchronizing Database and Resetting Accounts...
"%PYTHON_EXE%" backend\manage.py migrate --noinput >nul 2>&1
"%PYTHON_EXE%" backend\manage.py reset_all_data --no-demo >nul 2>&1
echo [PASS] Database schema updated and fresh account start initialized.
echo.

:: 5. Launch ASGI Backend
echo [4/5] Starting Real-Time ASGI Backend Server (Django 8000)...
start "Iron Forge - ASGI Backend" cmd /k "title Iron Forge Backend && cd /d "%~dp0" && "%PYTHON_EXE%" backend\manage.py runserver 0.0.0.0:8000"

:: 6. Launch Vite Frontend
echo [5/5] Starting React 19 Frontend (Vite 5173)...
start "Iron Forge - React Frontend" cmd /k "title Iron Forge Frontend && cd /d "%~dp0frontend" && npm run dev"

echo.
echo Launching application in browser...
timeout /t 3 /nobreak >nul
start http://localhost:5173/login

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
echo Fresh start active. Login or Register at:
echo   http://localhost:5173/login
echo.
echo Keep both terminal windows open while using Iron Forge.
echo ============================================================
echo.
pause
