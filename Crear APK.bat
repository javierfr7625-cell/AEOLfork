@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta Node.js: instala la version LTS de https://nodejs.org & pause & exit /b 1)
call npm ci || (pause & exit /b 1)
call npm run apk
pause
