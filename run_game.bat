@echo off
title The Quest for the Mesh - Server
echo ============================================
echo   THE QUEST FOR THE MESH
echo   Starting game server...
echo ============================================
echo.

:: Check if Python is available
python --version >nul 2>&1
if %errorlevel% neq 0 (
    py --version >nul 2>&1
    if %errorlevel% neq 0 (
        echo ERROR: Python is not installed!
        echo Please install Python from https://www.python.org/downloads/
        echo Make sure to check "Add Python to PATH" during install.
        pause
        exit /b 1
    )
    set PYTHON_CMD=py
) else (
    set PYTHON_CMD=python
)

:: Open browser after a short delay
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:6900"

:: Start the server
echo Starting server on http://localhost:6900 ...
echo.
:: Set your Groq API key here (or create a .env file)
if exist ".env" (
    for /f "tokens=1,2 delims==" %%a in (.env) do set %%a=%%b
)
%PYTHON_CMD% server.py

pause
