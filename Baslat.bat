@echo off
title Afis Sunucusu
cd /d "%~dp0"
set PORT=8080
set PANEL=http://localhost:%PORT%/yonetim
rem Afis zaten calisiyorsa ikinci kez baslatma, yalnizca paneli ac
curl.exe -s -m 2 http://127.0.0.1:%PORT%/api/info 2>nul | findstr "addresses" >nul
if not errorlevel 1 (
  start "" %PANEL%
  exit /b 0
)
set NODE=node
if exist "%~dp0node\node.exe" set NODE="%~dp0node\node.exe"
%NODE% -v >nul 2>&1
if errorlevel 1 (
  echo.
  echo  Node.js bulunamadi.
  echo  Afis-Kur.bat dosyasina cift tiklayin; gereken her seyi kendisi kurar.
  echo  Internet yoksa node.exe dosyasini bu klasordeki "node" klasorune koyun.
  echo  Ayrinti: KURULUM.txt
  echo.
  pause
  exit /b 1
)
rem Sunucu yanit verince paneli ac
start "" /b cmd /c "(curl.exe -s -o nul --retry 30 --retry-delay 1 --retry-connrefused http://127.0.0.1:%PORT%/api/info || timeout /t 3 >nul) & start %PANEL%"
:dongu
echo.
echo  Afis calisiyor. Bu pencereyi KAPATMAYIN; kapatirsaniz TV'ler yeni icerik alamaz.
echo.
%NODE% server.js %PORT%
echo.
echo  Sunucu durdu. 5 saniye sonra yeniden baslatiliyor... (Cikmak icin pencereyi kapatin)
timeout /t 5 >nul
goto dongu
