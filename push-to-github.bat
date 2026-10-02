@echo off
chcp 65001 >nul
title GodCar - Push to GitHub
color 0B
set "PATH=%LOCALAPPDATA%\Programs\Git\cmd;%PATH%"

echo =======================================================
echo          🚗 GodCar - Відправка на GitHub
echo =======================================================
echo.
echo Репозиторій: https://github.com/DimitriuDmytro/GotCar.git
echo Гілка: main
echo.
echo Завантаження проекту на GitHub...
echo (Якщо це перший раз, з'явиться віконце для входу в GitHub або браузер)
echo.
git push -u origin main

if %errorlevel% equ 0 (
    echo.
    echo =======================================================
    echo  [OK] Проект успішно завантажено на GitHub!
    echo  Посилання: https://github.com/DimitriuDmytro/GotCar
    echo =======================================================
) else (
    echo.
    echo =======================================================
    echo  Якщо виникла помилка:
    echo  1. Переконайтеся, що репозиторій GotCar створено на github.com
    echo  2. Або згенеруйте токен на: https://github.com/settings/tokens
    echo =======================================================
)

echo.
pause
