@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js est requis : installe-le depuis https://nodejs.org puis relance. & pause & exit /b 1)
if not exist node_modules (echo Installation... & call npm install --omit=dev --no-audit --no-fund)
set OPEN_TV=1
node server\index.js
pause
