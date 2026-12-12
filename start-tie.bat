@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title TIE PropTech Platform — 4-Service Dev Launcher

where node >nul 2>nul
if errorlevel 1 (
  echo [TIE ERR] Khong tim thay Node.js trong PATH. Vui long cai dat Node.js ^>= 20.
  pause
  exit /b 1
)

node "%~dp0scripts\dev-all.mjs" %*
set "EXIT_CODE=%ERRORLEVEL%"

if not "%EXIT_CODE%"=="0" (
  echo.
  echo [TIE] Chuong trinh ket thuc voi ma loi %EXIT_CODE%.
)
exit /b %EXIT_CODE%
