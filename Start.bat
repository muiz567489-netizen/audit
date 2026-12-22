@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title ARTS - Audit Recommendation Tracking System

echo ============================================================
echo   Audit Recommendation Tracking System (ARTS)
echo   Local Launcher
echo ============================================================
echo.

:: 1. Verify Node.js is installed
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not found in PATH.
  echo Please install Node.js LTS from https://nodejs.org/ and try again.
  echo.
  pause
  exit /b 1
)

:: 2. Verify npm is available
where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found on this system.
  echo Please reinstall Node.js from https://nodejs.org/ to restore npm.
  echo.
  pause
  exit /b 1
)

for /f "delims=" %%v in ('node -v') do set "NODE_VER=%%v"
echo [OK] Node.js detected (%NODE_VER%)

:: 3. Install dependencies if node_modules is missing
if not exist "node_modules\" (
  echo [INFO] Installing project dependencies for the first time...
  echo.
  call npm.cmd install
  if errorlevel 1 (
    echo.
    echo [ERROR] Dependency installation failed.
    echo Check your internet connection and try running Start.bat again.
    echo.
    pause
    exit /b 1
  )
  echo.
  echo [OK] Dependencies installed successfully.
)

:: 4. Check if the Vite dev server is already listening on port 5173
set "PORT_IN_USE="
for /f "tokens=1-5" %%a in ('netstat -ano ^| findstr /C:":5173 " ^| findstr /I "LISTENING"') do (
  set "PORT_IN_USE=%%e"
)

if defined PORT_IN_USE (
  echo [INFO] ARTS development server is already running on port 5173 ^(PID %PORT_IN_USE%^).
  echo [INFO] Opening http://localhost:5173/ in your default browser...
  start "" "http://localhost:5173/"
  echo.
  timeout /t 3 /nobreak >nul
  exit /b 0
)

:: 5. Open browser after brief startup delay and launch Vite dev server
echo [INFO] Starting Vite development server at http://localhost:5173/ ...
echo [INFO] Keep this window open while using ARTS. Press Ctrl+C to stop.
echo.

start "" /b cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:5173/"
call npm.cmd run dev -- --port 5173 --strictPort --bypass-lock

if errorlevel 1 (
  echo.
  echo [ERROR] Failed to start the development server.
  echo Check the error output above and ensure port 5173 is available.
  echo.
  pause
  exit /b 1
)

endlocal
