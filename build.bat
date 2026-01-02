@echo off
REM Outlook Mail Insight Extension Build Script
echo ========================================
echo    Outlook Mail Insight Extension
echo           Build Script v1.0
echo ========================================
echo.

REM Check if we're in the right directory
if not exist "package.json" (
    echo ERROR: package.json not found. Please run this script from the project root directory.
    pause
    exit /b 1
)

echo [1/5] Cleaning previous builds...
if exist "*.vsix" (
    del /q *.vsix
    echo      Removed old .vsix files
)

echo [2/5] Installing dependencies...
call npm install
if errorlevel 1 (
    echo ERROR: npm install failed
    pause
    exit /b 1
)

echo [3/5] Compiling TypeScript...
call npm run compile
if errorlevel 1 (
    echo ERROR: TypeScript compilation failed
    pause
    exit /b 1
)

echo [4/5] Packaging extension...
call vsce package
if errorlevel 1 (
    echo ERROR: Extension packaging failed
    pause
    exit /b 1
)

echo [5/5] Build complete!
echo.

REM Find and display the created .vsix file
for %%f in (*.vsix) do (
    echo SUCCESS: Extension packaged as %%f
    echo File size: 
    dir "%%f" | findstr "%%f"
    set VSIX_FILE=%%f
)

echo.
echo ========================================
echo           BUILD SUMMARY
echo ========================================
echo Package: %VSIX_FILE%
echo Status:  Ready for distribution
echo.
echo INSTALLATION INSTRUCTIONS:
echo 1. Share the .vsix file with users
echo 2. In VS Code: Ctrl+Shift+P ^> "Install from VSIX"
echo 3. Select the .vsix file
echo 4. Restart VS Code
echo.
echo For detailed instructions, see INSTALL.md
echo ========================================

pause