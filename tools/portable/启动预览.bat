@echo off
chcp 936 >nul
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0∆Ù∂Ø‘§¿¿.ps1"
if errorlevel 1 pause
