@echo off
rem TV'lerin yerel agdan baglanabilmesi icin 8080 portuna izin verir. Yalnizca yerel ag (Private) icin.
net session >nul 2>&1
if errorlevel 1 (
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
netsh advfirewall firewall delete rule name="Menu Ekran 8080" >nul 2>&1
netsh advfirewall firewall delete rule name="Afis 8080" >nul 2>&1
netsh advfirewall firewall add rule name="Afis 8080" dir=in action=allow protocol=TCP localport=8080 profile=private,domain
echo.
echo  Tamam: 8080 portu yerel ag icin acildi.
echo  Not: Wi-Fi/Ethernet baglantinizin ag profili "Ozel (Private)" olmali.
echo.
pause
