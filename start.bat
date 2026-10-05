@echo off
chcp 65001 >nul
title GodCar Platform + Telegram Bot + Public Tunnel
color 0B
cd /d "%~dp0"

set "PATH=C:\Program Files\nodejs;%PATH%"

echo =====================================================================
echo        GODCAR - PLATFORM + TELEGRAM BOT + PUBLIC TUNNEL
echo =====================================================================
echo.
echo  [1/3] Perevirka ta pidhotovka portiv 3000 i 4000...
powershell -NoProfile -ExecutionPolicy Bypass -Command "foreach($c in Get-NetTCPConnection -LocalPort 3000,4000 -State Listen -EA SilentlyContinue){Stop-Process -Id $c.OwningProcess -Force -EA SilentlyContinue}"

echo  [2/3] Zapusk vsikh servisiv v odnomu vikni:
echo        - 🚗 Backend API:      http://localhost:4000
echo        - 🌐 Frontend Web:     http://localhost:3000
echo        - 🤖 Telegram Bot:     @Got_Car_bot (Kanal: @godcar_official)
echo        - 🌍 Public Tunnel:    Genuie HTTPS posylannia dlia telefonu/noutbuka
echo.
echo =====================================================================
echo  Admin Credentials:
echo  - Email:    admin@godcar.ua
echo  - Password: GodCarAdmin2026!
echo =====================================================================
echo.
echo  [3/3] Vidkryvaiemo sajt u brauzeri cherez 5 sekund...
echo.

start "" cmd /c "timeout /t 5 /nobreak >nul & start http://localhost:3000"

call npm run dev
pause
