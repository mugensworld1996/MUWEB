@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Instala Node.js LTS primero. & pause & exit /b 1)
if not exist node_modules\electron\dist\electron.exe call npm install
if errorlevel 1 (echo No se pudieron instalar dependencias. & pause & exit /b 1)
call npm run desktop
