@echo off
setlocal
cd /d "%~dp0"

echo Creating a Sanity draft...
echo.
echo Usage: run_sanity_draft.bat "Title" "R2 image URL"
echo If omitted, values from scripts\sanity.local.json are used.
echo.

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\run_sanity_draft.ps1" -Title "%~1" -ImageUrl "%~2"
if errorlevel 1 (
  echo.
  echo Draft creation failed. Read the error above.
  pause
  exit /b 1
)

echo.
echo Draft creation completed. Open Sanity Studio to review it.
pause
