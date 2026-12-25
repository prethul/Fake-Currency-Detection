@echo off
cd /d "%~dp0"
if not exist ".tmp" mkdir ".tmp"
set "TEMP=%CD%\.tmp"
set "TMP=%TEMP%"
curl.exe -fsS http://127.0.0.1:8765/api/health >nul 2>nul || start "TakaSense - PyTorch" /min ".venv\Scripts\python.exe" web_api.py
cd frontend
curl.exe -fsS http://127.0.0.1:5173/ >nul 2>nul || start "TakaSense - Vite" /min npm.cmd run dev -- --host 127.0.0.1 --strictPort
for /l %%i in (1,1,45) do (
  curl.exe -fsS http://127.0.0.1:5173/api/health 2>nul | findstr /c:"ready" >nul && goto ready
  timeout /t 1 /nobreak >nul
)
echo Local model startup failed. Check the Python and Vite consoles.
pause
exit /b 1
:ready
start "" "http://127.0.0.1:5173/detector"
