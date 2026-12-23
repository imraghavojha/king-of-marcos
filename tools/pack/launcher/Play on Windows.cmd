@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File launcher\serve.ps1
pause
