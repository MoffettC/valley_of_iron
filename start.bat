@echo off
rem Starts the game server (needs Python). Logs are saved to src\logs.
cd /d "%~dp0"
start "" http://localhost:8000
python server.py
pause
