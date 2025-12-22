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

## 🎯 What's New

This version includes a complete UI overhaul with:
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
4. **Launch analysis** (rocket icon): Select time range, folder, and email count
5. **Review results**: Browse prioritized emails and read the insights summary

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
4. Configure your preferences:
   - **What is Important (Free Text)**: Describe important topics
   - **Important Topics (List)**: Add specific topics with priority (1-5)
   - **Less Important Topics (List)**: Add topics to deprioritize
5. Click **Save Settings**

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
- **Insights document**: Opens automatically with comprehensive summary

## 🎨 Architecture

```
src/
├── extension.ts                    # Main extension activation
├── types.ts                        # TypeScript interfaces
├── settingsManager.ts              # Settings persistence
├── outlookService.ts               # Microsoft Graph API integration
├── llmService.ts                   # GitHub Copilot integration
├── promptTemplates.ts              # AI prompt construction
├── sidebarViewProvider.ts          # Main sidebar webview
├── settingsViewProvider.ts         # Settings panel webview
├── launchOptionsViewProvider.ts    # Launch options webview
└── emailInsightsOrchestrator.ts   # Main analysis orchestration
```

## 🔍 How It Works

The extension follows an 8-step analysis process:

1. **Get User Profile**: Fetches your profile, manager, peers, and direct reports
2. **List Mail Folders**: Retrieves available folders
3. **Retrieve Emails**: Fetches emails with pagination support
4. **Construct Analysis Prompt**: Builds comprehensive prompt with your preferences
5. **Call LLM for Analysis**: Uses GitHub Copilot to analyze emails
6. **Update Sidebar**: Displays analyzed emails by priority
7. **Generate Insights Summary**: Creates comprehensive insights document
8. **Display Results**: Opens insights in new editor

## ⚙️ Configuration
All settings are stored locally in VS Code's global state and persist across sessions.

## 🔒 Privacy & Security

- **Access token stored locally** in VS Code's global state
- **Email content sent to GitHub Copilot** for analysis only
- **No permanent data storage** by the extension
- **You control** which emails are analyzed
- **Read-only access** to your Outlook account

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
│   ├── types.ts                        # Type definitions
│   ├── settingsManager.ts              # Settings service
│   ├── outlookService.ts               # Graph API client
│   ├── llmService.ts                   # Copilot integration
│   ├── promptTemplates.ts              # Prompt generation
│   ├── sidebarViewProvider.ts          # Main sidebar
│   ├── settingsViewProvider.ts         # Settings panel
│   ├── launchOptionsViewProvider.ts    # Launch dialog
│   └── emailInsightsOrchestrator.ts   # Main orchestrator
├── out/                                 # Compiled output
├── package.json                         # Extension manifest
└── tsconfig.json                        # TypeScript config
```

## 🐛 Troubleshooting

### Common Issues

**"Please configure your Outlook access token"**
- Add a valid token in Settings (gear icon)
- Ensure token hasn't expired (Graph Explorer tokens last 1 hour)

**"No language model available"**
- Install GitHub Copilot extension
- Verify Copilot is active (check status bar)
- Restart VS Code

**"Failed to fetch emails"**
- Verify access token is valid
- Check token permissions: `Mail.Read`, `User.Read`, `User.Read.All`
- Ensure emails exist in selected folder/time range

**Emails not displaying**
- Click refresh icon in sidebar
- Check VS Code Developer Tools for errors (Help → Toggle Developer Tools)

For more help, see [USAGE.md](USAGE.md).

## 📚 Resources

- [Microsoft Graph API Documentation](https://docs.microsoft.com/en-us/graph/api/overview)
- [VS Code Extension API](https://code.visualstudio.com/api)
- [GitHub Copilot](https://github.com/features/copilot)
- [Microsoft Graph Explorer](https://developer.microsoft.com/en-us/graph/graph-explorer)

## 🗺️ Roadmap

Future enhancements:
- [ ] Built-in OAuth flow (no manual token)
- [ ] Email reply suggestions
- [ ] Custom action buttons
- [ ] Email threading analysis
- [ ] Calendar integration
- [ ] Export analysis results
- [ ] Historical tracking
- [ ] Multi-account support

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

**Note**: This extension requires a GitHub Copilot subscription for AI-powered analysis. Fallback analysis is available without Copilot.
