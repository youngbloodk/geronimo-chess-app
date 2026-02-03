bat

@echo off
cd /d "%~dp0"
echo Starting Chess App...

:: Start the local server in the background
start "" python -m http.server 8000

:: Wait 2 seconds to make sure the server starts
timeout /t 2 /nobreak >nul

:: Open the browser automatically
start http://localhost:8000

:: Keep the window open so you can stop the server if needed
echo.
echo Press CTRL+C in this window to stop the server.
pause