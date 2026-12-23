@echo off
rem Tubai Japanese IME for Windows. This only starts files\install.ps1 next to it.
powershell.exe -NoProfile -ExecutionPolicy Bypass -STA -WindowStyle Hidden -File "%~dp0files\install.ps1"
if errorlevel 1 pause
