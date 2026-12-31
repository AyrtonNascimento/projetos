@echo off
rem Abre a plataforma neste computador para teste (precisa do Node.js).
cd /d "%~dp0"
node scripts\servidor-local.mjs --abrir
pause
