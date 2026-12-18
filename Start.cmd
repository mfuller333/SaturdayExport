@echo off
setlocal
cd /d "%~dp0"
if exist instance.txt set /p EXPORT_INSTANCE=<instance.txt
SaturdayExport.exe site
if errorlevel 1 pause
