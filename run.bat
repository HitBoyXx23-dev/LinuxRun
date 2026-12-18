@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22 or newer. & pause & exit /b 1)
node src\main.js %*
pause
