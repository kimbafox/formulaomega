@echo off
cd /d "%~dp0"
set PORT=4878
start "" "http://127.0.0.1:4878"
node server.js
if errorlevel 1 pause
