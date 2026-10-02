@echo off
chcp 65001 >nul
title GodCar - Відправка на GitHub
color 0B
set "PATH=%LOCALAPPDATA%\Programs\Git\cmd;%PATH%"

echo =======================================================
echo          🚗 GodCar - Відправка на GitHub
echo =======================================================
echo.
echo Репозиторій: https://github.com/DimitriuDmytro/GotCar.git
echo Гілка: main
echo.
echo Оберіть спосіб авторизації:
echo [1] Увійти через браузер (натисніть 1 або Enter)
echo [2] Використати GitHub Personal Access Token (натисніть 2)
echo.
set /p choice="Ваш вибір [1]: "

if "%choice%"=="2" (
    echo.
    echo Згенеруйте токен на: https://github.com/settings/tokens (галочка 'repo')
    set /p token="Вставте ваш токен (ghp_...): "
    if not "%token%"=="" (
        echo.
        echo Відправка проекту з токеном...
        git push -u "https://%token%@github.com/DimitriuDmytro/GotCar.git" main
        goto check_result
    )
)

echo.
echo Відправка через браузерну авторизацію...
git push -u origin main

:check_result
if %errorlevel% equ 0 (
    echo.
    echo =======================================================
    echo  [OK] Всі файли успішно завантажено на GitHub!
    echo  Ваш репозиторій: https://github.com/DimitriuDmytro/GotCar
    echo =======================================================
) else (
    echo.
    echo =======================================================
    echo  Якщо виникла помилка:
    echo  1. Переконайтеся, що репозиторій GotCar створено на https://github.com/new
    echo  2. Спробуйте варіант [2] із GitHub токеном
    echo =======================================================
)

echo.
pause
