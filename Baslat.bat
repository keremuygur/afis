@echo off
title Menu Ekran Sunucusu
cd /d "%~dp0"
set PORT=8080
set NODE=node
if exist "%~dp0node\node.exe" set NODE="%~dp0node\node.exe"
%NODE% -v >nul 2>&1
if errorlevel 1 (
  echo.
  echo  Node.js bulunamadi.
  echo  Node.js LTS kurulum dosyasini USB ile bu bilgisayara getirip kurun,
  echo  ya da node.exe dosyasini bu klasordeki "node" klasorune koyun.
  echo  Ayrinti: KURULUM.txt
  echo.
  pause
  exit /b 1
)
start "" /b cmd /c "timeout /t 3 >nul & start http://localhost:%PORT%/yonetim"
:dongu
echo.
echo  Menu Ekran calisiyor. Bu pencereyi KAPATMAYIN; kapatirsaniz TV'ler yeni icerik alamaz.
echo.
%NODE% server.js %PORT%
echo.
echo  Sunucu durdu. 5 saniye sonra yeniden baslatiliyor... (Cikmak icin pencereyi kapatin)
timeout /t 5 >nul
goto dongu
