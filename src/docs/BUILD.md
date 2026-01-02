# Outlook Mail Insight Extension - Build Guide

## Building the Extension for Distribution

This guide explains how to package the Outlook Mail Insight extension for offline installation by other users.

### Prerequisites

1. **Node.js**: Version 16 or higher
2. **VS Code Extension Manager**: Install globally
   ```bash
   npm install -g @vscode/vsce
   ```

### Build Steps

#### 1. Install Dependencies
```bash
npm install
```

#### 2. Compile TypeScript
```bash
npm run compile
```

#### 3. Package Extension
```bash
vsce package
```

This will create a `.vsix` file (e.g., `outlook-mail-insight-0.0.1.vsix`) in the project root.

### Distribution Options

#### Option 1: Direct Installation (Recommended)
Share the `.vsix` file with users who can install it via:

**VS Code UI:**
1. Open Extensions view (Ctrl+Shift+X)
2. Click "..." menu → "Install from VSIX..."
3. Select the `.vsix` file

**Command Line:**
```bash
code --install-extension outlook-mail-insight-0.0.1.vsix
```

#### Option 2: VS Code Marketplace
Publish to the marketplace for automatic updates:
```bash
vsce publish
```

### Package Contents

The packaged extension includes:
- ✅ Compiled JavaScript files (`out/` folder)
- ✅ Package manifest (`package.json`)
- ✅ README and documentation
- ✅ License file
- ❌ Source TypeScript files (excluded)
- ❌ Development files (excluded)
- ❌ Test files (excluded)

### Version Management

Update version before packaging:
```bash
# Update patch version (0.0.1 → 0.0.2)
vsce package patch

# Update minor version (0.0.1 → 0.1.0)  
vsce package minor

# Update major version (0.0.1 → 1.0.0)
vsce package major

# Specific version
vsce package 1.2.3
```

### Troubleshooting

#### Common Issues and Fixes

**"Repository URL missing"**
- Fixed: Added repository field to package.json

**"Broken links in README"**
- Fixed: Created USAGE.md file in project root

**"Missing publisher"**
- Fixed: Added publisher field to package.json

**"Compilation errors"**
- Run: `npm run compile` to check for TypeScript errors
- Fix any errors before packaging

#### Package Size Optimization

Current exclusions (via `.vscodeignore`):
- Source TypeScript files
- Test files and directories
- Development configuration
- Documentation markdown files
- Presentation assets

### Installation Instructions for End Users

Include these instructions with the `.vsix` file:

#### Prerequisites for Users
1. VS Code 1.85.0 or higher
2. GitHub Copilot extension (installed and active)
3. Microsoft Outlook account with access token

#### Installation Steps
1. Download the `outlook-mail-insight-x.x.x.vsix` file
2. Open VS Code
3. Go to Extensions (Ctrl+Shift+X)
4. Click the "..." menu → "Install from VSIX..."
5. Select the downloaded `.vsix` file
6. Restart VS Code if prompted
7. Look for the Mail Insights icon in the Activity Bar

#### Configuration Steps
1. Click the Mail Insights icon
2. Configure access token and preferences
3. Test connection
4. Run first analysis

### Automated Build Script

For convenience, you can create a batch file:

**Windows (build.bat):**
```batch
@echo off
echo Building Outlook Mail Insight Extension...
call npm install
call npm run compile
call vsce package --no-dependencies
echo Build complete! Look for the .vsix file.
pause
```

**macOS/Linux (build.sh):**
```bash
#!/bin/bash
echo "Building Outlook Mail Insight Extension..."
npm install
npm run compile
vsce package --no-dependencies
echo "Build complete! Look for the .vsix file."
```

### Security Considerations

- The extension requires network access for:
  - Microsoft Graph API (Outlook emails)
  - GitHub Copilot API (AI analysis)
- All data processing happens locally
- No data is transmitted to third parties
- Access tokens are stored securely in VS Code

### Support

For installation issues, users should:
1. Check VS Code version compatibility
2. Ensure GitHub Copilot is installed and active
3. Verify Microsoft account access
4. Check the troubleshooting section in USAGE.md