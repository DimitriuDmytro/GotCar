@echo off
chcp 65001 >nul
title GodCar Automotive Platform — Launcher
color 0B

echo =====================================================================
echo                 🚗 GODCAR — AUTOMOTIVE PLATFORM
echo =====================================================================
echo.
echo  [1/3] Налаштування середовища Node.js...
set "PATH=C:\Program Files\nodejs;%PATH%"

echo  [2/3] Запуск сервера Backend API (порт 4000)...
start "GodCar [1] Backend API (Port 4000)" cmd /k "cd /d D:\GodCar\backend && set PATH=C:\Program Files\nodejs;%%PATH%% && npx tsx watch src/index.ts"

echo  [3/3] Запуск клієнтського сайту Frontend (порт 3000)...
start "GodCar [2] Frontend Next.js (Port 3000)" cmd /k "cd /d D:\GodCar\frontend && set PATH=C:\Program Files\nodejs;%%PATH%% && npm run dev"

echo.
echo  Зачекайте кілька секунд для ініціалізації...
timeout /t 4 /nobreak >nul

echo  Відкриваємо платформу GodCar у вашому браузері...
start http://localhost:3000

echo.
echo =====================================================================
echo   ✅ Платформа GodCar успішно запущена!
echo.
echo   🌐 Головний сайт:       http://localhost:3000
echo   🛡️  Панель керування:    http://localhost:3000/admin
echo   🔍 VIN-перевірка:       http://localhost:3000/vin-check
echo   💼 Заявки клієнтів:     http://localhost:3000/admin/submissions
echo.
echo   Вхід адміністратора:
echo   - Email:    admin@godcar.ua
echo   - Пароль:   GodCarAdmin2026!
echo =====================================================================
echo.
echo  Щоб зупинити роботу серверів, просто закрийте відповідні вікна.
pause
