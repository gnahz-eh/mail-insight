# Outlook Mail Insight - User Guide

## Overview

Outlook Mail Insight is a VS Code extension that helps you analyze and prioritize your Outlook emails using AI-powered insights. It uses GitHub Copilot's language model to provide intelligent email analysis based on your personal preferences and priorities.

## Features

- **📧 Email Retrieval**: Fetch emails from your Outlook account via Microsoft Graph API
- **🤖 AI-Powered Analysis**: Analyze emails using GitHub Copilot's language model
- **🎯 Priority Classification**: Automatically categorize emails as high, medium, or low priority
- **⚙️ Customizable Preferences**: Define what's important and what's not important to you
- **📊 Insights Dashboard**: Get a comprehensive summary of your email patterns
- **👥 Organizational Context**: Uses your manager, peers, and direct reports for context-aware analysis

## Prerequisites

1. **VS Code**: Version 1.85.0 or higher
2. **GitHub Copilot**: The extension must be installed and active
3. **Outlook Access Token**: You'll need a valid access token to access your Outlook emails

## Getting Your Outlook Access Token

To use this extension, you need an OAuth access token for Microsoft Graph API:

### Option 1: Microsoft Graph Explorer (Recommended for Testing)

1. Visit [Microsoft Graph Explorer](https://developer.microsoft.com/en-us/graph/graph-explorer)
2. Sign in with your Microsoft account
3. Click on "Access token" in the left sidebar
4. Copy the token displayed

⚠️ **Note**: Tokens from Graph Explorer expire after 1 hour. For production use, consider implementing proper OAuth flow.

### Option 2: Azure App Registration (For Production)

## Overview
- Total emails analyzed: 10
- Emails received in last 24 hours: 51. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to "Azure Active Directory" > "App registrations"
3. Create a new registration or use an existing one
4. Add the following permissions:
   - `Mail.Read`
   - `User.Read`
   - `User.Read.All`
   - `Directory.Read.All`
5. Generate a token using your preferred authentication flow

## Installation

1. Install the extension from the VS Code Marketplace (or load it as a development extension)
2. Restart VS Code if needed

## Usage

### Step 1: Configure Settings

1. Click on the **Mail Insights** icon in the Activity Bar (left sidebar)
2. Click the **gear icon** (⚙️) in the sidebar header
3. Configure your settings:
   - **Access Token**: Paste your Outlook access token
   - **What is Important (Free Text)**: Describe topics, senders, or email types that are important to you
   - **Important Topics (List)**: Add specific topics with priority levels (1-5, where 5 is highest)
   - **Less Important Topics (List)**: Add topics that are less important (1-5, where 5 is least important)
4. Click **Save Settings**

#### Example Settings

**What is Important (Free Text)**:
```
Emails from my manager are always high priority. 
Project deadlines and customer escalations need immediate attention.
Meetings scheduled within the next 24 hours are important.
```

**Important Topics (List)**:
- Customer Issues (Priority: 5)
- Project Alpha (Priority: 4)
- Team Meetings (Priority: 3)

**Less Important Topics (List)**:
- Newsletters (Priority: 5)
- Social Media Notifications (Priority: 4)
- Internal Announcements (Priority: 2)

### Step 2: Launch Analysis

1. In the Mail Insights sidebar, click the **rocket icon** (🚀)
2. Configure your analysis options:
   - **Time Range**: Last 7 days, 30 days, 90 days, or custom range
   - **Mail Folder**: Select which folder to analyze (Inbox, Sent Items, etc.)
   - **Maximum Emails**: Choose how many emails to analyze (50, 100, 200, or 500)
3. Click **Launch Analysis**

### Step 3: Review Results

The analysis process will:

1. **Fetch your profile** and organizational context
2. **List mail folders** from your Outlook account
3. **Retrieve emails** based on your selected options
4. **Analyze emails** using AI with your preferences
5. **Display emails** in the sidebar, grouped by priority (High/Medium/Low)
6. **Generate insights** - A comprehensive summary opens in a new editor

### Step 4: Explore Email Details

- Click on any email in the sidebar to view:
  - Email subject, sender, recipients, and date
  - AI analysis with priority and category
  - Action items identified
  - Reasoning for the priority assignment
  - Full email body

## Understanding Priority Levels

### High Priority
- Urgent matters requiring immediate action
- Emails from important people (manager, executives)
- Matches your "important topics" with high priority
- Contains deadlines or time-sensitive information

### Medium Priority
- Requires attention but not urgent
- Meeting invitations and scheduling
- Questions that need responses
- Relevant to your current work

### Low Priority
- Informational emails (FYI)
- Newsletters and announcements
- Matches your "less important" criteria
- No immediate action required

## Tips for Best Results

1. **Be Specific in Your Preferences**: Instead of "work emails are important", try "Emails from customers about product issues"
2. **Use Priority Levels Wisely**: Reserve level 5 for truly critical topics
3. **Keep Your Access Token Updated**: Graph Explorer tokens expire after 1 hour
4. **Start Small**: Begin with 50-100 emails to see how the analysis works
5. **Review and Iterate**: Check if the AI's priority assignments match your expectations

## Troubleshooting

### "Please configure your Outlook access token"
- Make sure you've entered a valid token in Settings
- Check that the token hasn't expired
- Try the "Test Connection" button in Settings

### "No language model available"
- Ensure GitHub Copilot extension is installed
- Make sure Copilot is active (check bottom-right status bar)
- Restart VS Code if Copilot was just installed

### "Failed to fetch emails"
- Verify your access token is valid
- Check that your token has the required permissions
- Ensure you have emails in the selected folder and time range

## Privacy and Security

- **Your access token is stored locally** in VS Code's global state
- **Email content is sent to GitHub Copilot** for analysis
- **No data is stored permanently** by this extension (only during the session)
- **You control what emails are analyzed** through time range and folder selection

For more information, see the main [README.md](README.md) file.

