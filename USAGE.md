# Outlook Mail Insight - Example Usage

## Quick Start Guide

This guide walks you through using the Outlook Mail Insight extension for the first time.

### Step 1: Installation

1. Open Visual Studio Code
2. Install the extension (see README.md for installation methods)
3. Ensure you have the GitHub Copilot Chat extension installed (optional, for AI analysis)

### Step 2: First Run

1. Open Command Palette: `Ctrl+Shift+P` (Windows/Linux) or `Cmd+Shift+P` (Mac)
2. Type: `Analyze Outlook Emails`
3. Press Enter

### Step 3: Authentication

When you run the command for the first time:

1. A notification will appear with authentication instructions:
   ```
   To authenticate, please visit: https://microsoft.com/devicelogin
   and enter code: XXXXXXXXX
   ```

2. Click the notification or manually visit the URL
3. Enter the device code shown
4. Sign in with your Microsoft/Outlook account
5. Grant the requested permissions:
   - Read your email
   - Access your user profile

### Step 4: View Results

Once authenticated, the extension will:
- Fetch your 10 most recent emails
- Retrieve your user profile
- Analyze emails with AI (or use heuristic fallback)
- Display a comprehensive summary in markdown format

### Example Output

```markdown
# Email Analysis Summary for John Doe

**Analysis Date:** 12/22/2024, 2:45:30 AM

## Overview
- Total emails analyzed: 10
- Emails received in last 24 hours: 5

## Email Priority Assessment

### Email 1: Urgent: Q4 Report Due Today
- **Priority:** High
- **From:** manager@company.com
- **Received:** 12/22/2024, 1:30:15 AM
- **Preview:** Please submit the Q4 report by end of day. This is critical for...

### Email 2: Team Meeting Tomorrow
- **Priority:** Medium
- **From:** colleague@company.com
- **Received:** 12/21/2024, 11:45:30 PM
- **Preview:** Just a reminder about our team sync tomorrow at 10 AM...

## Summary
- High Priority: 2
- Medium Priority: 5
- Low Priority: 3
```

## Features Explained

### Email Fetching
- Retrieves the 10 most recent emails from your Outlook inbox
- Uses Microsoft Graph API for secure access
- Only accesses email metadata and preview (not full content)

### User Profile
- Gets your display name, email, and job title
- Used to personalize the analysis context

### AI Analysis (with GitHub Copilot)
The extension sends a structured prompt to GitHub Copilot that includes:
- All email subjects, senders, and previews
- Your user profile information
- Instructions to analyze priority and categorize emails

### Fallback Analysis
If Copilot is unavailable, uses keyword detection:
- **High Priority**: Contains "urgent", "important", "ASAP", "deadline"
- **Medium Priority**: Contains "meeting", "action", "review", "please"
- **Low Priority**: Everything else

## Tips

1. **Re-authentication**: If your session expires, simply run the command again
2. **Refresh Analysis**: Run the command anytime to get an updated analysis
3. **Multiple Accounts**: Sign out from the device flow to switch accounts
4. **Privacy**: Email data is only sent to GitHub Copilot for analysis (if enabled)

## Troubleshooting

### "Failed to fetch emails"
- Ensure you have an active internet connection
- Check that you completed the authentication flow
- Verify your Microsoft account has access to Outlook

### "GitHub Copilot Chat extension is not installed"
- The extension will work with fallback analysis
- To use AI features, install GitHub Copilot Chat from the marketplace

### "No emails found to analyze"
- Check that you have emails in your Outlook inbox
- Verify your email account is properly configured

## Advanced Usage

### Customizing the Analysis
Future versions will support:
- Adjusting the number of emails to analyze
- Custom priority rules
- Filtering by sender or date range
- Export options (PDF, HTML)

### Integration Ideas
The extension can be extended to:
- Automatically create tasks in VS Code from high-priority emails
- Set reminders for action items
- Integrate with calendar for meeting preparation
- Generate daily/weekly email digests

## Security Notes

- Authentication uses Microsoft's secure OAuth 2.0 Device Code Flow
- No passwords are stored by the extension
- Email content is not persisted locally
- Microsoft Graph API access is read-only
- Copilot analysis is optional and can be disabled

## Next Steps

1. Try analyzing your emails with the command
2. Check the generated summary for insights
3. Use the priority information to organize your work
4. Run the analysis regularly for ongoing email management

For more information, see the main [README.md](../README.md) file.
