@echo off
chcp 65001 >nul
title GotCar Telegram Bot Terminal
color 0B

cd /d "%~dp0"
if not exist "package.json" (
    if exist "D:\GodCar\TelegramBot\package.json" cd /d "D:\GodCar\TelegramBot"
)

echo ======================================================
echo    🚗 GotCar Telegram Channel Auto-Publisher Bot 🤖
echo ======================================================
echo.
echo  Канал публікацій: @gotcarofficial
echo  Сайт платформи:   https://gotcar.com.ua
echo  Автоперевірка:    кожні 30 секунд
echo.
echo ======================================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ПОМИЛКА] Node.js не знайдено в системі!
    echo Будь ласка, переконайтеся, що Node.js встановлено.
    pause
    exit /b 1
)

echo [*] Перевірка підключення до Telegram та GotCar API...
call npm run health
if %errorlevel% neq 0 (
    echo.
    echo [УВАГА] Помилка під час перевірки health-check.
)

echo.
echo [*] Запуск постійного сервісу Telegram-бота...
echo [!] Щоб зупинити бота, натисніть Ctrl+C або закрийте це вікно.
echo.

call npm run start

if %errorlevel% neq 0 (
    echo.
    echo [УВАГА] Бот завершив роботу з кодом: %errorlevel%
    pause
)
