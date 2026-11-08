@echo off
setlocal

cd /d "%~dp0"
title Thien Dao Tien Cung - Project Launcher

if not exist "node_modules\vite\bin\vite.js" goto missing_vite

rem Neu project da chay tren cong 5173 thi chi mo lai trinh duyet.
netstat -ano | findstr /C:":5173 " | findstr /C:"LISTENING" >nul
if not errorlevel 1 goto already_running

rem Node.js is required to run Vite. Do not open the browser if it is missing.
where node >nul 2>nul
if errorlevel 1 goto missing_node

echo Dang khoi dong Thien Dao Tien Cung...
start "Thien Dao Tien Cung - Vite Server" cmd /k "cd /d ""%~dp0"" && node node_modules\vite\bin\vite.js --host 127.0.0.1 --port 5173 --strictPort"

rem Wait up to 15 seconds for Vite to start before opening the browser.
set /a attempts=0
:wait_for_server
timeout /t 1 /nobreak >nul
netstat -ano | findstr /C:":5173 " | findstr /C:"LISTENING" >nul
if not errorlevel 1 goto server_ready
set /a attempts+=1
if %attempts% lss 15 goto wait_for_server

echo [LOI] Vite chua khoi dong duoc tren cong 5173.
echo Hay xem cua so "Thien Dao Tien Cung - Vite Server" de doc loi.
pause
exit /b 1

:already_running
echo Project dang chay tai http://localhost:5173
start "" "http://localhost:5173"
exit /b 0

:server_ready
echo Project da san sang tai http://localhost:5173
start "" "http://localhost:5173"
exit /b 0

:missing_node
echo [LOI] May tinh chua tim thay Node.js (lenh node).
echo Vite can Node.js de khoi dong project.
echo Hay cai dat Node.js ban LTS tu: https://nodejs.org/en/download
echo Trong qua trinh cai dat, hay giu tuy chon them Node.js vao PATH.
echo Cai dat xong, dong cua so nay va mo lai CHAY_PROJECT.bat.
pause
exit /b 1

:missing_vite
echo [LOI] Khong tim thay Vite trong node_modules.
echo Hay mo Terminal tai thu muc project va chay: pnpm install
echo Sau do chay lai file CHAY_PROJECT.bat.
pause
exit /b 1
