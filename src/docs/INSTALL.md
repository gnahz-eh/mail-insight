# Outlook Mail Insight Extension - Installation Guide

## For End Users

### Quick Installation

1. **Download** the extension file: `outlook-mail-insight-0.0.1.vsix`
2. **Open VS Code**
3. **Install from VSIX**:
   - Press `Ctrl+Shift+P` (Cmd+Shift+P on Mac)
   - Type "Install from VSIX"
   - Select the downloaded `.vsix` file
4. **Restart VS Code** if prompted

### Alternative Installation Method

1. **Extensions View**: Press `Ctrl+Shift+X` (Cmd+Shift+X on Mac)
2. **Menu Options**: Click the `...` menu at the top of Extensions view
3. **Install from VSIX**: Select "Install from VSIX..."
4. **Choose File**: Browse and select the `.vsix` file

### Command Line Installation

```bash
code --install-extension outlook-mail-insight-0.0.1.vsix
```

## Prerequisites

Before using the extension, ensure you have:

✅ **VS Code 1.85.0+**: Check via Help → About  
✅ **GitHub Copilot**: Install from Extensions marketplace  
✅ **Outlook Account**: Microsoft 365 or Outlook.com  
✅ **Access Token**: From Microsoft Graph Explorer  

## First Time Setup

### 1. Find the Extension
- Look for the **Mail Insights** icon in the Activity Bar (left side)
- If not visible, go to View → Extensions and search for "Outlook Mail Insight"

### 2. Configure Settings
1. Click the **Mail Insights** icon
2. Click the **gear icon** (⚙️) 
3. Enter your **Access Token**
4. Click **Test Connection** to verify
5. Set your preferences and priorities
6. Click **Save Settings**

### 3. Get Your Access Token
1. Visit [Microsoft Graph Explorer](https://developer.microsoft.com/en-us/graph/graph-explorer)
2. Sign in with your Microsoft account  
3. Click "Access token" in the sidebar
4. Copy the token (expires in 1 hour)

### 4. Run Your First Analysis
1. Click the **rocket icon** (🚀)
2. Choose time range (start with "Last 7 days")
3. Select folder (usually "Inbox")
4. Set email count (start with 50)
5. Click **Launch Analysis**

## What to Expect

### Analysis Process (2-3 minutes)
- ⏳ **Step 1-2**: Getting profile and folders (10 seconds)
- ⏳ **Step 3**: Retrieving emails (30 seconds)  
- ⏳ **Step 4-5**: AI analysis (60-90 seconds)
- ⏳ **Step 6-8**: Generating insights (30 seconds)

### Results
- 📧 **Sidebar**: Emails grouped by priority (High/Medium/Low)
- 📊 **Dashboard**: Visual insights and analytics (opens automatically)
- 📋 **History**: Save and restore analysis sessions (optional)

## Troubleshooting

### Extension Not Visible
- **Restart VS Code** after installation
- Check Extensions view for "Outlook Mail Insight"  
- Look for Mail Insights icon in Activity Bar

### "Please configure access token"
- Get fresh token from Graph Explorer
- Paste complete token (long string of characters)
- Use Test Connection button to verify

### "No language model available"  
- Install GitHub Copilot from Extensions marketplace
- Sign in to Copilot (check status bar)
- Restart VS Code after Copilot installation

### "Failed to fetch emails"
- Check internet connection
- Verify token hasn't expired (Graph Explorer tokens last 1 hour)
- Try smaller email count (50 instead of 200)
- Check selected folder has emails in the time range

## Privacy & Security

🔒 **Your Data**:
- Access token stored locally in VS Code (encrypted)
- Email content sent to GitHub Copilot for analysis only
- No data stored on external servers
- You control what emails are analyzed

🛡️ **Permissions**:
- Read-only access to your Outlook emails  
- Cannot send, delete, or modify emails
- Cannot access other Microsoft services

## Getting Help

📖 **Documentation**: See [USAGE.md](USAGE.md) for detailed guide  
🐛 **Issues**: Report problems via GitHub Issues  
💡 **Questions**: Check troubleshooting section first  

## Uninstallation

To remove the extension:
1. Go to Extensions view (`Ctrl+Shift+X`)
2. Find "Outlook Mail Insight"  
3. Click gear icon → Uninstall
4. Restart VS Code

---

**Enjoy smarter email management! 🚀**