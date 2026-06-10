@echo off
echo ==========================================
echo    销售作战室 - 本地服务器
echo ==========================================
echo.
echo 正在启动服务器...
echo.

powershell -ExecutionPolicy Bypass -File "%~dp0server.ps1"
