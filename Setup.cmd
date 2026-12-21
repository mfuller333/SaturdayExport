@echo off
setlocal
cd /d "%~dp0"
echo Saturday Export - optional local SQL backend
echo Run as your normal Windows account. This creates SaturdayExportLab.
echo Choose only a local development instance. Close the site before setup.
if /i "%~1"=="--existing" goto existing
echo.
echo 1. Local SQL2025 named instance
echo 2. Local SQLEXPRESS named instance
echo 3. Local default instance
echo 4. Install SQL Server 2025 Express with WinGet
echo 5. Exit
choice /c 12345 /m "Select an option"
if errorlevel 5 exit /b 0
if errorlevel 4 goto install
if errorlevel 3 (set "EXPORT_INSTANCE=DEFAULT") else if errorlevel 2 (set "EXPORT_INSTANCE=SQLEXPRESS") else (set "EXPORT_INSTANCE=SQL2025")
where ollama >nul 2>&1
if errorlevel 1 goto model
echo Start the local model service before continuing.
choice /m "Download or refresh the embedding model and prepare the lab"
if errorlevel 2 exit /b 0
ollama pull qwen3-embedding:0.6b
if errorlevel 1 goto fail
goto setup
:existing
if not defined EXPORT_INSTANCE exit /b 2
:setup
SaturdayExport.exe init
if errorlevel 1 goto fail
echo Review the synthetic correction before indexing.
echo A late load missed statistics maintenance. The original plan took 42
echo minutes on replay. Refreshing date statistics and recompiling brought it back to 12.
if /i "%~1"=="--existing" goto review
choice /m "Index this reviewed training example"
if errorlevel 2 goto save
:review
SaturdayExport.exe review
if errorlevel 1 goto fail
SaturdayExport.exe check
if errorlevel 1 goto fail
:save
>instance.txt echo %EXPORT_INSTANCE%
echo Ready. Open Start.cmd and select Local SQL + embeddings.
if /i not "%~1"=="--existing" pause
exit /b 0
:install
echo Use the Basic local installation. Then run Setup.cmd again and select SQLEXPRESS.
winget install --exact --id Microsoft.SQLServer.2025.Express --source winget --interactive
if errorlevel 1 goto fail
pause
exit /b 0
:model
choice /m "Install the local model runtime using WinGet"
if errorlevel 2 exit /b 0
winget install --exact --id Ollama.Ollama --source winget --interactive
if errorlevel 1 goto fail
echo Open the model runtime and restart Setup.cmd from a new window.
pause
exit /b 0
:fail
echo Setup stopped. See the troubleshooting section in README.md.
if /i not "%~1"=="--existing" pause
exit /b 1
