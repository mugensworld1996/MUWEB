@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Instala Node.js LTS primero. & pause & exit /b 1)
echo Abre http://127.0.0.1:8080 en tu navegador.
node desktop\host.mjs
pause
