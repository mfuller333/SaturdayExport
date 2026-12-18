@echo off
setlocal
cd /d "%~dp0"
where cl >nul 2>&1
if errorlevel 1 (
  for /f "tokens=*" %%V in ('"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath') do call "%%V\VC\Auxiliary\Build\vcvars64.bat"
)
where cl >nul 2>&1 || exit /b 1
if not exist ..\bin\native mkdir ..\bin\native
cd ..\bin\native
cl /nologo /O2 /MT /LD ..\..\native\cosine.cpp /link /OUT:ExportCpu.dll || exit /b 1
if /I "%~1"=="cpu" exit /b 0
nvcc -O2 -arch=native --shared -Xcompiler /MT ..\..\native\cosine.cu -o ExportGpu.dll
exit /b %ERRORLEVEL%
