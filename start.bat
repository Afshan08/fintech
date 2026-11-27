@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo   FraudShield - Starting Application
echo ============================================

:: 1. Install backend dependencies if missing
if not exist "server\node_modules" (
    echo [1/4] Installing backend dependencies...
    pushd server
    call npm install
    if errorlevel 1 (
        echo Failed to install backend dependencies.
        popd
        pause
        exit /b 1
    )
    popd
) else (
    echo [1/4] Backend dependencies already installed.
)

:: 2. Install frontend dependencies if missing
if not exist "node_modules" (
    echo [2/4] Installing frontend dependencies...
    call npm install
    if errorlevel 1 (
        echo Failed to install frontend dependencies.
        pause
        exit /b 1
    )
) else (
    echo [2/4] Frontend dependencies already installed.
)

:: 3. Start Backend API in the background within this same terminal
echo [3/4] Starting Backend API Server (http://localhost:5000)...
start /b "" cmd /c "cd /d "%~dp0server" && npm run dev"

:: Give the backend a moment to initialize before starting Vite
timeout /t 2 /nobreak >nul

:: 4. Start Frontend Vite dev server in the foreground
echo [4/4] Starting Frontend Client (http://localhost:5173)...
echo.
echo Press Ctrl+C or close this window to stop.
call npm run dev
