# Development and Testing Guide

## Setting Up Your Development Environment

### Prerequisites
- Node.js (v20.x or later)
- npm (v10.x or later)
- Visual Studio Code (v1.85.0 or later)
- A Microsoft/Outlook account for testing

### Initial Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/zhe_microsoft/outlook-mail-insight.git
   cd outlook-mail-insight
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Compile the TypeScript code:
   ```bash
   npm run compile
   ```

## Development Workflow

### Watch Mode
For continuous development, use watch mode to automatically recompile on changes:
```bash
npm run watch
```

### Running the Extension
1. Open the project in VS Code
2. Press `F5` to start debugging
3. This opens a new "Extension Development Host" window
4. In the new window, press `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac)
5. Type "Analyze Outlook Emails" and press Enter
6. Follow the authentication prompts

### Debugging
- Set breakpoints in `src/extension.ts`
- Use the Debug Console in VS Code to view output
- Console logs appear in the Extension Development Host's Debug Console

## Code Quality

### Linting
Run ESLint to check code quality:
```bash
npm run lint
```

### Type Checking
TypeScript compilation will catch type errors:
```bash
npm run compile
```

## Testing the Extension

### Manual Testing Steps

1. **Test Authentication Flow**
   - Run the command
   - Verify device code appears in notification
   - Complete authentication in browser
   - Confirm authentication succeeds

2. **Test Email Fetching**
   - Ensure you have emails in your Outlook inbox
   - Run the command
   - Verify emails are fetched successfully
   - Check for proper error handling if no emails exist

3. **Test User Profile Fetching**
   - Verify user profile information is retrieved
   - Check that display name and email are shown correctly

4. **Test AI Analysis (with Copilot)**
   - Install GitHub Copilot Chat extension
   - Run the command
   - Verify AI-generated analysis appears
   - Check priority assignments and categorization

5. **Test Fallback Analysis (without Copilot)**
   - Disable or uninstall GitHub Copilot Chat
   - Run the command
   - Verify heuristic-based analysis works
   - Confirm priority counts are accurate

6. **Test Summary Display**
   - Verify summary opens in new tab
   - Check markdown formatting
   - Ensure all email details are displayed

### Test Scenarios

#### Scenario 1: First-Time User
- Clear any cached credentials
- Run extension
- Follow full authentication flow
- Verify first-time experience is smooth

#### Scenario 2: Empty Inbox
- Use an account with no emails
- Verify appropriate message is shown
- Ensure no errors occur

#### Scenario 3: Large Inbox
- Use an account with many emails
- Verify only 10 most recent are analyzed
- Check performance is acceptable

#### Scenario 4: Network Issues
- Disconnect internet
- Run the command
- Verify error messages are user-friendly
- Reconnect and retry

## Building for Production

### Create Extension Package
1. Install vsce (VS Code Extension Manager):
   ```bash
   npm install -g @vscode/vsce
   ```

2. Package the extension:
   ```bash
   vsce package
   ```

3. This creates a `.vsix` file that can be:
   - Installed locally
   - Shared with others
   - Published to VS Code Marketplace

### Installation from VSIX
```bash
code --install-extension outlook-mail-insight-0.0.1.vsix
```

## Common Development Issues

### Issue: TypeScript compilation errors
**Solution**: 
- Ensure all dependencies are installed: `npm install`
- Check TypeScript version matches package.json
- Clear `out` directory and recompile

### Issue: Extension not loading
**Solution**:
- Check `package.json` main entry points to `./out/extension.js`
- Verify compilation succeeded
- Check Extension Development Host console for errors

### Issue: Authentication fails
**Solution**:
- Verify internet connection
- Check Microsoft service status
- Try clearing Azure credentials: `az account clear` (if Azure CLI is installed)
- Use a different browser for device code authentication

### Issue: Copilot integration not working
**Solution**:
- Verify GitHub Copilot Chat extension is installed
- Check VS Code version supports language model API
- Test with fallback mode first

## Code Structure

### Main Components

1. **activate()**: Extension entry point
   - Registers commands
   - Sets up subscriptions

2. **analyzeOutlookEmails()**: Main workflow orchestrator
   - Manages progress notifications
   - Coordinates all steps
   - Handles errors

3. **createGraphClient()**: Authentication helper
   - Creates Microsoft Graph client
   - Handles device code flow
   - Returns authenticated client

4. **getOutlookEmails()**: Email fetcher
   - Retrieves 10 most recent emails
   - Transforms data to internal format
   - Handles API errors

5. **getUserProfile()**: Profile fetcher
   - Gets user information
   - Returns display name and email

6. **analyzeEmailsWithCopilot()**: AI analyzer
   - Builds prompt with email data
   - Calls GitHub Copilot API
   - Falls back to heuristic analysis

7. **buildPrompt()**: Prompt builder
   - Formats email data for LLM
   - Includes user context
   - Provides analysis instructions

8. **generateFallbackSummary()**: Heuristic analyzer
   - Uses keyword matching
   - Calculates priorities
   - Generates markdown report

9. **showSummary()**: Display handler
   - Opens new document
   - Shows markdown formatted summary

## Contributing

### Before Submitting PR
1. Run linter: `npm run lint`
2. Compile successfully: `npm run compile`
3. Test all scenarios manually
4. Update documentation if needed
5. Add code comments for complex logic

### Code Style
- Use TypeScript strict mode
- Follow existing naming conventions
- Add JSDoc comments for public functions
- Keep functions small and focused
- Handle all error cases

## Future Enhancements

Ideas for extending the extension:
- [ ] Add configuration options
- [ ] Support multiple email accounts
- [ ] Implement email filtering (by sender, date, etc.)
- [ ] Add email action commands (mark as read, delete, etc.)
- [ ] Create tasks from high-priority emails
- [ ] Generate daily/weekly digest reports
- [ ] Add keyboard shortcuts
- [ ] Implement caching for better performance
- [ ] Add unit tests
- [ ] Add integration tests
- [ ] Support for other email providers (Gmail, etc.)

## Resources

- [VS Code Extension API](https://code.visualstudio.com/api)
- [Microsoft Graph API Documentation](https://docs.microsoft.com/en-us/graph/)
- [Azure Identity SDK](https://docs.microsoft.com/en-us/javascript/api/overview/azure/identity-readme)
- [GitHub Copilot Extension Guide](https://code.visualstudio.com/api/extension-guides/language-model)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)

## Support

For development questions or issues:
1. Check this guide
2. Review VS Code extension samples
3. Search existing issues
4. Create a new issue with details
