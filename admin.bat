@echo off
chcp 65001 >nul
title Portfolio dashboard
cd /d "%~dp0"
if not exist node_modules (
  echo Installing dependencies for the first time...
  call npm install
)
echo Starting the dashboard server...
start "" /min cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:3000/admin/"
echo.
echo Dashboard:  http://localhost:3000/admin/
echo Close this window (or press Ctrl+C) to stop the server.
echo.
node server/index.js
pause
