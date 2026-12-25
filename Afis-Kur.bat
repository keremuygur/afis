@echo off
rem Afis tek tusla kurulum (Windows 10 ve 11). Cift tiklayin; yonetici olarak acmaniz gerekmez.
setlocal
title Afis Kurulumu
set "KAYNAK=%~dp0"
if exist "%~dp0server.js" if exist "%~dp0kurulum\kur.ps1" goto kur

echo.
echo  Afis indiriliyor...
set "GECICI=%TEMP%\afis-kurulum-%RANDOM%%RANDOM%"
mkdir "%GECICI%" || goto hata
if not defined AFIS_ZIP set "AFIS_ZIP=https://github.com/keremuygur/afis/archive/refs/heads/main.zip"
curl.exe -fL --retry 3 --progress-bar -o "%GECICI%\afis.zip" "%AFIS_ZIP%" || goto hata
"%SystemRoot%\System32\tar.exe" -xf "%GECICI%\afis.zip" -C "%GECICI%" --strip-components=1 || goto hata
set "KAYNAK=%GECICI%\"

:kur
powershell -NoProfile -ExecutionPolicy Bypass -File "%KAYNAK%kurulum\kur.ps1"
set "SONUC=%ERRORLEVEL%"
if defined GECICI rmdir /s /q "%GECICI%"
if not "%SONUC%"=="0" goto hata
if not defined AFIS_SESSIZ timeout /t 10
exit /b 0

:hata
echo.
echo  Kurulum tamamlanamadi. Internet baglantinizi denetleyip yeniden deneyin.
echo.
if not defined AFIS_SESSIZ pause
exit /b 1
