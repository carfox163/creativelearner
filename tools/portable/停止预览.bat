@echo off
chcp 936 >nul
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Í£Ö¹Ô¤ÀÀ.ps1"
timeout /t 3 >nul
