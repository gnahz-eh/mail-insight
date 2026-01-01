# Quick Start: Running Integration Tests with Your Token

## Step 1: Get Your Access Token

1. Go to: https://developer.microsoft.com/en-us/graph/graph-explorer
2. Sign in with your Microsoft 365 account
3. Click "Access token" in the sidebar
4. Click "Copy" button

## Step 2: Add Token to Test File

Open: `src/services/__tests__/outlookService.integration.test.ts`

Find line 22 and replace `YOUR_ACCESS_TOKEN_HERE` with your token:

```typescript
// BEFORE:
const ACCESS_TOKEN = 'YOUR_ACCESS_TOKEN_HERE';

// AFTER (with your actual token):
const ACCESS_TOKEN = 'eyJ0eXAiOiJKV1QiLCJub25jZSI6Ik...your-full-token-here...';
```

## Step 3: Run the Tests

```bash
npm test -- outlookService.integration.test.ts
```

## What You'll See

The tests will:
- ✅ Fetch your user profile from Microsoft Graph
- ✅ Get your manager, peers, and direct reports
- ✅ List all your mail folders
- ✅ Retrieve 5 recent emails from your Inbox
- ✅ Test connection and client reset

## Expected Output

```
📧 User Profile: { "displayName": "Your Name", "mail": "you@company.com" }
👥 Extended Profile: { "manager": "Boss Name", "peersCount": 3 }
📁 Mail Folders: Inbox (1234 items), Sent Items (456 items)...
📨 Retrieved 5 emails from last 7 days
✅ All tests passed!
```

## Token Expired?

Tokens expire after 1 hour. If you see authentication errors:
1. Go back to Graph Explorer
2. Get a fresh token
3. Replace the old token in the test file
4. Run tests again

## Security Note

⚠️ **NEVER commit this file with a real token!** 
- Tokens give access to your email and profile
- Keep the token local only
- Git is configured to ignore token changes (see .gitignore)

---

For more details, see [TESTING.md](TESTING.md)
