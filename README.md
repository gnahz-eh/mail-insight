# Outlook Mail Insight

A Visual Studio Code extension that analyzes and prioritizes your Outlook emails using AI-powered insights from GitHub Copilot.

## Features

- **Fetch Recent Emails**: Retrieves your latest emails from Outlook using Microsoft Graph API
- **User Profile Integration**: Gets your Outlook user profile for personalized analysis
- **AI-Powered Analysis**: Uses GitHub Copilot to analyze email priority and generate insights
- **Smart Prioritization**: Automatically categorizes emails by priority (High, Medium, Low)
- **Summary Report**: Generates a comprehensive markdown report with actionable insights

## Prerequisites

1. **Visual Studio Code** (version 1.85.0 or higher)
2. **Microsoft Account** with access to Outlook/Microsoft 365
3. **GitHub Copilot Chat Extension** (optional but recommended for AI-powered analysis)

## Installation

### For Development

1. Clone this repository:
   ```bash
   git clone https://github.com/zhe_microsoft/outlook-mail-insight.git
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

1. Package the extension (requires `vsce`):
   ```bash
   npm install -g @vscode/vsce
   vsce package
   ```

2. Install the generated `.vsix` file in VS Code:
   - Open VS Code
   - Go to Extensions view (`Ctrl+Shift+X` or `Cmd+Shift+X`)
   - Click on the `...` menu and select "Install from VSIX..."
   - Select the generated `.vsix` file

## Usage

1. Open the Command Palette (`Ctrl+Shift+P` or `Cmd+Shift+P`)
2. Type and select: `Analyze Outlook Emails`
3. Follow the authentication prompts:
   - A notification will appear with a device code
   - Visit the provided URL and enter the code
   - Sign in with your Microsoft account
4. Wait for the analysis to complete
5. View the generated summary report in a new tab

## How It Works

The extension follows a four-step process:

1. **Fetch Emails**: Connects to Microsoft Graph API to retrieve your 10 most recent emails
2. **Get User Profile**: Retrieves your Outlook user profile information
3. **AI Analysis**: Builds a comprehensive prompt with email data and sends it to GitHub Copilot's language model for analysis
4. **Display Summary**: Shows a formatted markdown report with:
   - Priority assessment for each email
   - Category classification
   - Key action items
   - Overall insights

## Authentication

The extension uses Azure Device Code Flow for authentication with the following scopes:
- `https://graph.microsoft.com/.default`

This allows the extension to:
- Read your email messages
- Access your user profile

**Note**: Your credentials are handled securely by the Azure Identity library and are never stored by the extension.

## Fallback Mode

If GitHub Copilot Chat is not available, the extension uses a heuristic-based analysis that:
- Detects urgent keywords (urgent, important, ASAP, deadline)
- Identifies meeting requests and action items
- Provides basic priority classification

## Configuration

Currently, the extension uses default settings. Future versions may include:
- Number of emails to analyze (currently 10)
- Custom priority rules
- Email filtering options
- Output format preferences

## Development

### Project Structure

```
outlook-mail-insight/
├── src/
│   └── extension.ts          # Main extension code
├── out/                       # Compiled JavaScript (generated)
├── .vscode/
│   ├── launch.json           # Debug configuration
│   └── tasks.json            # Build tasks
├── package.json              # Extension manifest
├── tsconfig.json             # TypeScript configuration
└── README.md                 # This file
```

### Building

```bash
npm run compile          # Compile TypeScript
npm run watch           # Watch mode for development
npm run lint            # Run ESLint
```

### Testing

To test the extension:
1. Press `F5` to launch the Extension Development Host
2. In the new window, open Command Palette and run "Analyze Outlook Emails"
3. Complete the authentication flow
4. Verify the summary report is generated

## Known Issues

- First-time authentication requires manual device code entry
- Large inboxes may take longer to analyze (currently limited to 10 emails)
- Requires active internet connection for API calls

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## License

See [LICENSE](LICENSE) file for details.

## Privacy

This extension:
- Only accesses email metadata and previews (not full content)
- Does not store any email data locally
- Uses Microsoft's secure authentication
- Sends email data to GitHub Copilot only for analysis (if enabled)

## Support

For issues or questions:
1. Check the [Issues](https://github.com/zhe_microsoft/outlook-mail-insight/issues) page
2. Create a new issue with details about your problem
3. Include VS Code version, OS, and error messages if applicable