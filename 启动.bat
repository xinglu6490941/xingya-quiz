@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动星芽闯关服务...
start "xingya-server" node server/server.js
timeout /t 3 >nul
start "" http://127.0.0.1:3000
