@echo off
chcp 65001 >nul
echo 正在啟動「覓食天氣 MoodBite」伺服器...
start "" http://127.0.0.1:8000
python "%~dp0server.py"
pause
