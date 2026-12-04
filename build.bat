@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
    python tools\build.py
) else (
    py -3 tools\build.py
)
if errorlevel 1 (
    echo Build failed.
    pause
    exit /b 1
)
echo Open docs\index.html in your browser.
pause
