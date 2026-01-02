#!/bin/bash
# Outlook Mail Insight Extension Build Script

echo "========================================"
echo "    Outlook Mail Insight Extension"
echo "           Build Script v1.0"  
echo "========================================"
echo

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "ERROR: package.json not found. Please run this script from the project root directory."
    exit 1
fi

echo "[1/5] Cleaning previous builds..."
if ls *.vsix 1> /dev/null 2>&1; then
    rm -f *.vsix
    echo "      Removed old .vsix files"
fi

echo "[2/5] Installing dependencies..."
npm install
if [ $? -ne 0 ]; then
    echo "ERROR: npm install failed"
    exit 1
fi

echo "[3/5] Compiling TypeScript..."
npm run compile
if [ $? -ne 0 ]; then
    echo "ERROR: TypeScript compilation failed"
    exit 1
fi

echo "[4/5] Packaging extension..."
vsce package
if [ $? -ne 0 ]; then
    echo "ERROR: Extension packaging failed"
    exit 1
fi

echo "[5/5] Build complete!"
echo

# Find and display the created .vsix file
VSIX_FILE=$(ls *.vsix 2>/dev/null | head -n1)
if [ -n "$VSIX_FILE" ]; then
    echo "SUCCESS: Extension packaged as $VSIX_FILE"
    echo "File size: $(ls -lh "$VSIX_FILE" | awk '{print $5}')"
else
    echo "ERROR: No .vsix file found after packaging"
    exit 1
fi

echo
echo "========================================"
echo "           BUILD SUMMARY"
echo "========================================"
echo "Package: $VSIX_FILE"
echo "Status:  Ready for distribution"
echo
echo "INSTALLATION INSTRUCTIONS:"
echo "1. Share the .vsix file with users"
echo "2. In VS Code: Ctrl+Shift+P > \"Install from VSIX\""
echo "3. Select the .vsix file"
echo "4. Restart VS Code"
echo
echo "For detailed instructions, see INSTALL.md"
echo "========================================"
