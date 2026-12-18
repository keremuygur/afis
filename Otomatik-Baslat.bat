@echo off
rem Bilgisayar acilinca Menu Ekran'i otomatik baslatir (Baslangic klasorune kisayol koyar).
set HEDEF=%~dp0Baslat.bat
powershell -NoProfile -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Startup')+'\Menu Ekran.lnk'); $s.TargetPath='%HEDEF%'; $s.WorkingDirectory='%~dp0'; $s.WindowStyle=7; $s.Save()"
echo.
echo  Tamam: Bilgisayar her acildiginda Menu Ekran kendiliginden baslayacak.
echo  Kaldirmak icin: Win+R  ^>  shell:startup  ^>  "Menu Ekran" kisayolunu silin.
echo.
pause
