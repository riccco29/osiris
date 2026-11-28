@echo off
chcp 65001 >nul
rem Ouvre le port 3000 (Pop Party) sur les réseaux privés. À lancer en tant qu'administrateur.
net session >nul 2>&1 || (echo Clic droit sur ce fichier puis "Executer en tant qu'administrateur". & pause & exit /b 1)
netsh advfirewall firewall delete rule name="Pop Party" >nul 2>&1
netsh advfirewall firewall add rule name="Pop Party" dir=in action=allow protocol=TCP localport=3000 profile=private
echo.
echo Port 3000 autorise sur le reseau prive. Tu peux lancer start.bat.
pause
