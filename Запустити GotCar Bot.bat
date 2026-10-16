@echo off
chcp 65001 >nul
title GotCar Telegram Auto-Publisher Bot
color 0B

echo =========================================================
echo    🚗 GotCar Telegram Channel Auto-Publisher Bot 🤖
echo =========================================================
echo.
echo  Канал публікацій: @gotcarofficial
echo  Сайт платформи:   https://gotcar.com.ua
echo  Автоперевірка:    кожні 30 секунд
echo.
echo =========================================================
echo.

cd /d "D:\GodCar\TelegramBot"

echo [*] Перевірка підключення до системи GotCar...
call npm run health

echo.
echo [*] Запуск постійного сервісу бота...
echo [!] Для зупинки бота закрийте це чорне вікно або натисніть Ctrl+C
echo.

call npm run start

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ПОМИЛКА] Бот завершив роботу з помилкою.
    pause
)
