# Outlook Mail Insight

A Visual Studio Code extension that analyzes and prioritizes your Outlook emails using AI-powered insights from GitHub Copilot. Customize your preferences, configure analysis options, and get intelligent email insights directly in VS Code.

## ✨ Features

- **📧 Smart Email Retrieval**: Fetch emails from your Outlook account with customizable filters
- **🎯 AI-Powered Priority Analysis**: Automatically categorize emails as high, medium, or low priority
- **⚙️ Customizable Preferences**: Define what's important and what's not important to you
- **📊 Comprehensive Insights**: Get detailed analysis with action items and recommendations
- **👥 Organizational Context**: Leverages your manager, peers, and direct reports for better analysis
- **🗂️ Sidebar Integration**: Dedicated Mail Insights view in the Activity Bar
- **🔍 Email Details**: Click any email to see full content with AI analysis
- **📋 History Management**: Save and restore complete analysis sessions with local storage
- **🔄 Smart Insight Restoration**: "Show Last Insight" button intelligently handles ongoing vs completed analysis
- **🗑️ History Controls**: Delete individual or all history entries with confirmation dialogs
- **🔧 Connection Testing**: Test your Outlook access token directly from the settings panel
- **📱 Interactive Dashboard**: Enhanced dashboard with clickable elements and filtering capabilities

## 🎯 What's New

### Latest Updates:
- **📋 Insight History**: Complete session history with local storage - save and restore analysis sessions
- **🔄 Smart Last Insight**: "Show Last Insight" intelligently detects ongoing analysis vs. completed history
- **🗑️ History Management**: Delete individual entries or clear all history with confirmation dialogs
- **🔧 Enhanced Connection Testing**: Reliable access token validation directly from settings
- **📱 Interactive Dashboard**: Clickable action items, category filtering, and enhanced visual feedback
- **✅ Improved User Experience**: Simplified welcome guide, logical button ordering, and hover effects
- **🎨 UI/UX Enhancements**: Better icons, consistent styling, and responsive design throughout

### Previous Features:
- **Activity Bar Icon**: Quick access to Mail Insights
- **Settings Panel**: Configure your access token and preferences  
- **Launch Options**: Customize time range, folder, and email count
- **Interactive Sidebar**: Browse analyzed emails grouped by priority
- **Real-time Progress**: Track analysis progress with visual feedback

## 📋 Prerequisites

1. **Visual Studio Code** (version 1.85.0 or higher)
2. **GitHub Copilot** extension (installed and active)
3. **Outlook Access Token** (get from Microsoft Graph Explorer or Azure)

## 🚀 Quick Start

1. **Install the extension** in VS Code
2. **Click the Mail Insights icon** in the Activity Bar (left sidebar)
3. **Configure settings** (gear icon): Add your Outlook access token and preferences
4. **Test connection** (optional): Verify your token works with the "Test Connection" button
5. **Launch analysis** (rocket icon): Select time range, folder, and email count
6. **Review results**: Browse prioritized emails and read the insights summary
7. **View history** (clipboard icon): Access saved analysis sessions anytime
8. **Show last insight** (eye icon): Quickly restore your most recent or ongoing analysis

## 📦 Installation

### For Development

1. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/outlook-mail-insight.git
   cd outlook-mail-insight
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Compile the extension:
   ```bash
   npm run compile
   ```

4. Press `F5` in VS Code to open a new Extension Development Host window

### For Users

1. Package the extension:
   ```bash
   npm install -g @vscode/vsce
   vsce package
   ```

2. Install the `.vsix` file:
   - Extensions view → `...` menu → "Install from VSIX..."

## 🔑 Getting an Access Token

### Option 1: Microsoft Graph Explorer (Quick Testing)

1. Visit [Graph Explorer](https://developer.microsoft.com/en-us/graph/graph-explorer)
2. Sign in with your Microsoft account
3. Click "Access token" and copy it
4. ⚠️ Note: Token expires after 1 hour

### Option 2: Azure App Registration (Production)

1. Create an app in [Azure Portal](https://portal.azure.com)
2. Add permissions: `Mail.Read`, `User.Read`, `User.Read.All`, `Directory.Read.All`
3. Generate a token using OAuth flow

## 📖 Usage Guide

### Step 1: Configure Settings

1. Click the **Mail Insights** icon in the Activity Bar
2. Click the **gear icon** (⚙️) in the sidebar
3. Enter your **Access Token**
4. **Test Connection** (optional): Use the "Test Connection" button to verify your token
5. Configure your preferences:
   - **What is Important (Free Text)**: Describe important topics
   - **Important Topics (List)**: Add specific topics with priority (1-5)
   - **Less Important Topics (List)**: Add topics to deprioritize
6. **Configure History Storage** (optional): Set a local folder path to save analysis sessions
7. Click **Save Settings**

### Step 2: Launch Analysis

1. Click the **rocket icon** (🚀) in the sidebar
2. Select options:
   - **Time Range**: Last 7/30/90 days or custom
   - **Mail Folder**: Inbox, Sent Items, etc.
   - **Max Emails**: 50, 100, 200, or 500
3. Click **Launch Analysis**

### Step 3: Review Results

- **Sidebar**: Emails grouped by priority (High/Medium/Low)
- **Click email**: View full content with AI analysis
- **Insights dashboard**: Opens automatically with comprehensive summary
- **Interactive elements**: Click action items and categories to filter emails
- **History tracking**: Sessions are automatically saved (if storage path configured)

### Step 4: Manage History

- **View History** (📋): Browse all saved analysis sessions
- **Show Last Insight** (👁️): Quickly restore most recent analysis  
- **Delete Entries** (🗑️): Remove individual history items or clear all
- **Load Previous Sessions**: Click any history entry to restore complete analysis state

## 🎨 Architecture

```
src/
├── extension.ts                    # Main extension activation
├── types/
│   └── index.ts                    # TypeScript interfaces
├── services/
│   ├── settingsManager.ts          # Settings persistence
│   ├── outlookService.ts           # Microsoft Graph API integration
│   ├── llmService.ts               # GitHub Copilot integration
│   └── historyManager.ts           # History storage and retrieval
├── templates/
│   └── promptTemplates.ts          # AI prompt construction
├── providers/
│   ├── sidebarViewProvider.ts      # Main sidebar webview
│   ├── settingsViewProvider.ts     # Settings panel webview
│   ├── launchOptionsViewProvider.ts # Launch options webview
│   └── DashboardViewProvider.ts    # Interactive insights dashboard
└── orchestrators/
    └── emailInsightsOrchestrator.ts # Main analysis orchestration
```

## 🔍 How It Works

The extension follows a comprehensive analysis workflow:

### Core Analysis Process (8 Steps):
1. **Get User Profile**: Fetches your profile, manager, peers, and direct reports
2. **List Mail Folders**: Retrieves available folders
3. **Retrieve Emails**: Fetches emails with pagination support
4. **Construct Analysis Prompt**: Builds comprehensive prompt with your preferences
5. **Call LLM for Analysis**: Uses GitHub Copilot to analyze emails
6. **Update Sidebar**: Displays analyzed emails by priority
7. **Generate Insights Summary**: Creates comprehensive insights dashboard
8. **Display Results**: Opens interactive insights dashboard and saves history

### History Management:
- **Automatic Saving**: Complete analysis sessions saved locally (if configured)
- **Smart Restoration**: "Show Last Insight" detects ongoing vs completed analysis
- **Session Persistence**: All data including emails, analysis, and dashboard state preserved
- **Interactive Loading**: Click any history entry to restore complete analysis state

## ⚙️ Configuration

### Settings Storage
- All settings stored locally in VS Code's global state
- Settings persist across VS Code sessions
- Access token encrypted in VS Code's secure storage

### History Storage (Optional)
- Configure a local folder path in settings to enable history saving
- Example: `C:\Users\YourName\Documents\MailInsights`
- Each analysis session creates a timestamped folder with complete data
- History includes emails, analysis results, insights, and metadata

### Connection Testing
- Built-in "Test Connection" button validates access tokens
- Real-time feedback on token validity and user information
- Supports both temporary and long-lived tokens

## 🔒 Privacy & Security

- **Access token stored securely** in VS Code's encrypted global state
- **Email content sent to GitHub Copilot** for analysis only during active sessions
- **Local history storage** - all data remains on your machine (optional feature)
- **No cloud sync** - complete control over your data
- **You control** which emails are analyzed and when
- **Read-only access** to your Outlook account - no modifications made
- **Session isolation** - each analysis is independent
- **Secure token testing** - connection validation without data exposure

## 🛠️ Development

### Building

```bash
npm run compile      # Compile TypeScript
npm run watch        # Watch mode for development
npm run lint         # Run ESLint
```

### Testing

1. Press `F5` to launch Extension Development Host
2. Test the extension features
3. Check the Output panel for logs

### Project Structure

```
outlook-mail-insight/
├── src/
│   ├── extension.ts                    # Extension activation
│   ├── types/
│   │   └── index.ts                    # Type definitions
│   ├── services/
│   │   ├── settingsManager.ts          # Settings service
│   │   ├── outlookService.ts           # Graph API client
│   │   ├── llmService.ts               # Copilot integration
│   │   └── historyManager.ts           # History management
│   ├── templates/
│   │   └── promptTemplates.ts          # Prompt generation
│   ├── providers/
│   │   ├── sidebarViewProvider.ts      # Main sidebar
│   │   ├── settingsViewProvider.ts     # Settings panel
│   │   ├── launchOptionsViewProvider.ts # Launch dialog
│   │   └── DashboardViewProvider.ts    # Interactive dashboard
│   └── orchestrators/
│       └── emailInsightsOrchestrator.ts # Main orchestrator
├── out/                                 # Compiled output
├── package.json                         # Extension manifest
└── tsconfig.json                        # TypeScript config
```

## 🐛 Troubleshooting

### Common Issues

**"Please configure your Outlook access token"**
- Add a valid token in Settings (gear icon)
- Use "Test Connection" button to verify token validity
- Ensure token hasn't expired (Graph Explorer tokens last 1 hour)

**"No language model available"**
- Install GitHub Copilot extension
- Verify Copilot is active (check status bar)
- Restart VS Code

**"Failed to fetch emails"**
- Verify access token is valid using "Test Connection"
- Check token permissions: `Mail.Read`, `User.Read`, `User.Read.All`
- Ensure emails exist in selected folder/time range

**"Connection test failed"**
- Check network connectivity
- Verify token format (should be a long string of characters)
- Ensure token has required Microsoft Graph permissions
- Try generating a new token from Graph Explorer

**Emails not displaying**
- Click refresh or "Show Last Insight" button in sidebar
- Check VS Code Developer Tools for errors (Help → Toggle Developer Tools)
- Verify analysis completed successfully (check Output panel)

**History not saving**
- Configure history storage path in settings
- Ensure the folder path exists and is writable
- Check VS Code Developer Tools for permission errors

**History not loading**
- Verify history storage path is still valid
- Check if history folder contains required files
- Try refreshing the history list

For more help, see [USAGE.md](USAGE.md).

## 📚 Resources

- [Microsoft Graph API Documentation](https://docs.microsoft.com/en-us/graph/api/overview)
- [VS Code Extension API](https://code.visualstudio.com/api)
- [GitHub Copilot](https://github.com/features/copilot)
- [Microsoft Graph Explorer](https://developer.microsoft.com/en-us/graph/graph-explorer)

## 🗺️ Roadmap

### Current Features ✅
- AI-powered email analysis with GitHub Copilot
- Priority-based email categorization
- Interactive dashboard with filtering
- Complete history management system
- Connection testing and validation
- Local data storage and privacy

### Upcoming Enhancements
- [ ] Built-in OAuth flow (eliminate manual token entry)
- [ ] Email reply suggestions powered by AI
- [ ] Custom action buttons and workflows
- [ ] Email threading and conversation analysis
- [ ] Calendar integration for meeting insights
- [ ] Export analysis results (PDF, CSV, JSON)
- [ ] Advanced historical tracking and trends
- [ ] Multi-account support for different mailboxes
- [ ] Browser-based configuration panel
- [ ] Team sharing and collaboration features
- [ ] Mobile companion app integration
- [ ] Advanced filtering and search capabilities

## 🤝 Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

See [LICENSE](LICENSE) file for details.

## 👤 Author

Created with ❤️ for better email management in VS Code.

---

**💡 Pro Tips**: 
- Configure history storage to never lose your analysis sessions
- Use "Show Last Insight" to quickly jump back to recent work
- Test your connection before running large analyses  
- Delete old history entries to keep your workspace clean

**Note**: This extension requires a GitHub Copilot subscription for AI-powered analysis. Access token from Microsoft Graph is required for Outlook integration.
