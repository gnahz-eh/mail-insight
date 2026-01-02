# Testing Guide

This extension has two types of tests:

## 1. Unit Tests (Mocked)

Unit tests run automatically without requiring any real API access. They use mocks for all external dependencies.

**Run unit tests:**
```bash
npm test
```

**Run with coverage:**
```bash
npm run test:coverage
```

**Run in watch mode:**
```bash
npm run test:watch
```

## 2. Integration Tests (Real API)

Integration tests make real calls to Microsoft Graph API to verify the extension works with actual Outlook data.

### Getting an Access Token

To run integration tests, you need a valid Microsoft Graph access token:

1. **Using Graph Explorer (Easiest):**
   - Go to [Microsoft Graph Explorer](https://developer.microsoft.com/en-us/graph/graph-explorer)
   - Sign in with your Microsoft 365 account
   - Click on **"Access token"** in the sidebar
   - Click **"Copy"** to copy the token
   - Token is valid for 1 hour

2. **Required Permissions:**
   - `User.Read` - Read user profile
   - `User.Read.All` - Read extended profile (manager, peers, reports)
   - `Mail.Read` - Read emails
   - `MailboxSettings.Read` - Read mail folders

### Running Integration Tests

1. **Edit the integration test file:**
   Open [src/services/__tests__/outlookService.integration.test.ts](../src/services/__tests__/outlookService.integration.test.ts)

2. **Replace the token:**
   ```typescript
   // Find this line (around line 22)
   const ACCESS_TOKEN = 'YOUR_ACCESS_TOKEN_HERE';
   
   // Replace with your actual token
   const ACCESS_TOKEN = 'eyJ0eXAiOiJKV1QiLCJub...'; // Your token here
   ```

3. **Run the integration tests:**
   ```bash
   npm test -- outlookService.integration.test.ts
   ```

4. **Run with verbose output:**
   ```bash
   npm test -- outlookService.integration.test.ts --verbose
   ```

### What Integration Tests Cover

The integration tests verify:

✅ **User Profile Fetching**
- Basic user information (name, email, job title)
- Extended profile (manager, peers, direct reports)

✅ **Mail Folder Operations**
- List all mail folders including nested folders
- Display folder statistics (total items, unread count)

✅ **Email Retrieval**
- Fetch emails from Inbox (last 7 days)
- Progress callback functionality
- Date range filtering
- Email metadata (subject, sender, recipients, body preview)

✅ **Connection Testing**
- Token validation
- Client initialization and reset

✅ **Error Handling**
- Invalid folder IDs
- Empty date ranges
- Missing data scenarios

### Example Output

When running integration tests with a valid token, you'll see output like:

```
📧 User Profile:
{
  "id": "abc123...",
  "displayName": "John Doe",
  "mail": "john.doe@company.com",
  "jobTitle": "Software Engineer",
  "department": "Engineering"
}

📁 Mail Folders:
📂 Inbox (1234 items, 56 unread)
  └─ Archive (890 items, 0 unread)
📂 Sent Items (456 items, 0 unread)
📂 Drafts (12 items, 12 unread)

📨 Progress: 5/5 emails retrieved

✅ Retrieved 5 emails from last 7 days:
1. Project Update - Q4 Planning
   From: Jane Manager <jane@company.com>
   Date: 2025-12-20T14:30:00Z
   Preview: Hi team, here's the update on our Q4 planning...

...
```

## Test Coverage

View test coverage report:
```bash
npm run test:coverage
```

Coverage report will be generated in the `coverage/` directory. Open `coverage/lcov-report/index.html` in a browser to view detailed coverage.

## Troubleshooting

### "Access token not configured" error
- Make sure you've replaced `YOUR_ACCESS_TOKEN_HERE` with an actual token
- Verify the token hasn't expired (tokens expire after 1 hour)

### "Failed to fetch" errors
- Check your internet connection
- Verify you have the required Microsoft Graph permissions
- Try getting a fresh token from Graph Explorer

### Integration tests are skipped
- This is normal if you haven't provided a token
- Tests automatically skip when `ACCESS_TOKEN = 'YOUR_ACCESS_TOKEN_HERE'`
- Provide a real token to enable integration tests

### TypeScript compilation errors
- Run `npm run compile` to check for compilation issues
- Make sure all dependencies are installed: `npm install`

## Best Practices

1. **Never commit tokens** - Keep tokens out of source control
2. **Use unit tests for CI/CD** - Integration tests are for manual validation
3. **Refresh tokens regularly** - Tokens expire after 1 hour
4. **Check coverage** - Aim for >80% code coverage on unit tests
5. **Run integration tests before releases** - Verify real API compatibility

## Additional Resources

- [Microsoft Graph Documentation](https://docs.microsoft.com/en-us/graph/)
- [Graph Explorer](https://developer.microsoft.com/en-us/graph/graph-explorer)
- [Jest Documentation](https://jestjs.io/)
- [VS Code Extension Testing](https://code.visualstudio.com/api/working-with-extensions/testing-extension)
