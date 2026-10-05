@echo off
:: Batch script to add godcar.ua to Windows hosts file
echo ===================================================
echo   GodCar Local Domain Setup (godcar.ua -> 127.0.0.1)
echo ===================================================

:: Check for administrative rights
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [!] Running with Administrator privileges...
    powershell -Command "Start-Process cmd -ArgumentList '/c \"\"%~f0\"\"' -Verb RunAs"
    exit /b
)

:: Check if entry already exists in hosts
findstr /i "godcar.ua" "%windir%\System32\drivers\etc\hosts" >nul
if %errorLevel% equ 0 (
    echo [OK] godcar.ua is already in your hosts file!
) else (
    echo. >> "%windir%\System32\drivers\etc\hosts"
    echo 127.0.0.1 godcar.ua >> "%windir%\System32\drivers\etc\hosts"
    echo 127.0.0.1 api.godcar.ua >> "%windir%\System32\drivers\etc\hosts"
    echo [SUCCESS] Added 127.0.0.1 godcar.ua to %windir%\System32\drivers\etc\hosts
)

ipconfig /flushdns >nul
echo.
echo ===================================================
echo [DONE] Now http://godcar.ua:3000 will open your local site!
echo ===================================================
pause
