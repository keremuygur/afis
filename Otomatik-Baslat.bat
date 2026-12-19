@echo off
rem Bilgisayar acilinca Afis'i otomatik baslatir (Baslangic klasorune kisayol koyar).
set HEDEF=%~dp0Baslat.bat
rem Eski adla (Menu Ekran) kurulmus bir kisayol varsa kaldirilir
powershell -NoProfile -Command "Remove-Item -ErrorAction SilentlyContinue ([Environment]::GetFolderPath('Startup')+'\Menu Ekran.lnk')"
powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Startup')+'\Afis.lnk'); $s.TargetPath='%HEDEF%'; $s.WorkingDirectory='%~dp0'; $s.WindowStyle=7; $s.Save()"
echo.
echo  Tamam: Bilgisayar her acildiginda Afis kendiliginden baslayacak.
echo  Kaldirmak icin: Win+R  ^>  shell:startup  ^>  "Afis" kisayolunu silin.
echo.
pause
