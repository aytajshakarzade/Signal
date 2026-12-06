@echo off
cd /d "%~dp0"
powershell -NoProfile -File "%~dp0SETUP-INTEGRATIONS.ps1"
pause
