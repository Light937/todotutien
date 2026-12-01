@echo off
setlocal

cd /d "%~dp0"
title Thien Dao Tien Cung

echo ==========================================
echo        KHOI CHAY THIEN DAO TIEN CUNG
echo ==========================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [LOI] Chua tim thay Node.js. Hay cai dat Node.js roi thu lai.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [LOI] Chua tim thay npm. Hay kiem tra lai cai dat Node.js.
    pause
    exit /b 1
)

if not exist "node_modules\.bin\vite.cmd" (
    echo [LOI] Chua co dependencies cua du an.
    echo Hay mo terminal tai thu muc nay va chay: corepack pnpm install
    pause
    exit /b 1
)

echo Dang khoi dong may chu phat trien...
echo Trinh duyet se tu mo khi may chu san sang.
echo Nhan Ctrl+C de dung chuong trinh.
echo.

call npm run dev -- --open

if errorlevel 1 (
    echo.
    echo [LOI] Khong the khoi dong ung dung. Hay kiem tra thong bao o tren.
    pause
)

endlocal
