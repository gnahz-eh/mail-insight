/**
 * Integration tests for OutlookService with real Microsoft Graph API
 * 
 * IMPORTANT: These tests make real API calls to Microsoft Graph.
 * To run these tests:
 * 1. Replace YOUR_ACCESS_TOKEN_HERE with a valid Microsoft Graph access token
 * 2. Run: npm test -- outlookService.integration.test.ts
 * 
 * To get an access token:
 * 1. Go to https://developer.microsoft.com/en-us/graph/graph-explorer
 * 2. Sign in with your Microsoft account
 * 3. Click on "Access token" in the sidebar
 * 4. Copy the token
 * 
 * Note: Tokens expire after 1 hour. You'll need to refresh if tests fail with auth errors.
 */

import { OutlookService } from '../outlookService';
import { SettingsManager } from '../settingsManager';

// ⚠️ REPLACE THIS WITH YOUR ACTUAL ACCESS TOKEN ⚠️
var ACCESS_TOKEN = 'YOUR_ACCESS_TOKEN_HERE';

// Skip these tests by default to avoid accidental runs without a token
var runIntegrationTests = ACCESS_TOKEN !== 'YOUR_ACCESS_TOKEN_HERE';

describe('OutlookService Integration Tests', () => {
  let outlookService: OutlookService;
  let mockSettingsManager: SettingsManager;

  beforeAll(() => {
    if (!runIntegrationTests) {
      console.log('\n⚠️  Integration tests skipped. Please provide a valid ACCESS_TOKEN in the test file.\n');
    }
  });

  beforeEach(() => {
    // Create a mock settings manager that returns the hardcoded token
    mockSettingsManager = {
      getSettings: () => ({
        accessToken: ACCESS_TOKEN,
        importantFreeText: '',
        importantHints: [],
        notImportantHints: []
      }),
      saveSettings: jest.fn(),
      hasAccessToken: () => !!ACCESS_TOKEN,
      addPriorityHint: jest.fn(),
      removePriorityHint: jest.fn(),
      updatePriorityHint: jest.fn()
    } as any;

    outlookService = new OutlookService(mockSettingsManager);
  });

  describe('Real API Calls', () => {
    // Skip all tests if no token is provided
    const testOrSkip = runIntegrationTests ? it : it.skip;

    testOrSkip('should fetch user profile from Microsoft Graph', async () => {
      const profile = await outlookService.getUserProfile();

      console.log('\n📧 User Profile:', JSON.stringify(profile, null, 2));

      expect(profile).toBeDefined();
      expect(profile.id).toBeDefined();
      expect(profile.displayName).toBeDefined();
      expect(profile.mail || profile.userPrincipalName).toBeDefined();
    }, 30000); // 30 second timeout

    testOrSkip('should fetch extended user profile', async () => {
      const extendedProfile = await outlookService.getExtendedUserProfile();

      console.log('\n👥 Extended Profile:', JSON.stringify({
        user: extendedProfile.displayName,
        manager: extendedProfile.manager?.displayName || 'None',
        peersCount: extendedProfile.peers?.length || 0,
        directReportsCount: extendedProfile.directReports?.length || 0
      }, null, 2));

      expect(extendedProfile).toBeDefined();
      expect(extendedProfile.id).toBeDefined();
    }, 30000);

    testOrSkip('should list mail folders', async () => {
      const folders = await outlookService.listMailFolders();

      console.log('\n📁 Mail Folders:');
      folders.forEach(folder => {
        const indent = folder.parentFolderId ? '  └─ ' : '📂 ';
        console.log(`${indent}${folder.displayName} (${folder.totalItemCount} items, ${folder.unreadItemCount} unread)`);
      });

      expect(folders).toBeDefined();
      expect(folders.length).toBeGreaterThan(0);
      expect(folders[0].id).toBeDefined();
      expect(folders[0].displayName).toBeDefined();
    }, 30000);

    testOrSkip('should retrieve emails from Inbox', async () => {
      // First get folders to find Inbox
      const folders = await outlookService.listMailFolders();
      const inbox = folders.find(f => f.displayName === 'Inbox');

      if (!inbox) {
        console.log('\n⚠️  Inbox folder not found, skipping email retrieval test');
        return;
      }

      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7); // Last 7 days

      let retrievedCount = 0;
      const emails = await outlookService.retrieveEmails(
        inbox.id,
        startDate,
        endDate,
        5, // Get only 5 emails for testing
        'both',
        (retrieved, total) => {
          retrievedCount = retrieved;
          console.log(`📨 Progress: ${retrieved}/${total} emails retrieved`);
        }
      );

      console.log(`\n✅ Retrieved ${emails.length} emails from last 7 days:`);
      emails.forEach((email, index) => {
        console.log(`${index + 1}. ${email.subject}`);
        console.log(`   From: ${email.from.name} <${email.from.address}>`);
        console.log(`   Date: ${email.receivedDateTime}`);
        console.log(`   Preview: ${email.bodyPreview.substring(0, 100)}...`);
        console.log('');
      });

      expect(emails).toBeDefined();
      expect(Array.isArray(emails)).toBe(true);
      if (emails.length > 0) {
        expect(emails[0].id).toBeDefined();
        expect(emails[0].subject).toBeDefined();
        expect(emails[0].from).toBeDefined();
      }
    }, 60000); // 60 second timeout for email retrieval

    testOrSkip('should test connection successfully', async () => {
      const isConnected = await outlookService.testConnection();

      console.log(`\n🔌 Connection Status: ${isConnected ? '✅ Connected' : '❌ Failed'}`);

      expect(isConnected).toBe(true);
    }, 30000);

    testOrSkip('should reset client and reconnect', async () => {
      // First call to initialize client
      const profile1 = await outlookService.getUserProfile();
      expect(profile1).toBeDefined();

      // Reset client
      outlookService.resetClient();
      console.log('\n🔄 Client reset');

      // Second call should work with new client
      const profile2 = await outlookService.getUserProfile();
      expect(profile2).toBeDefined();
      expect(profile2.id).toBe(profile1.id);

      console.log('✅ Client successfully reset and reconnected');
    }, 30000);
  });

  describe('Error Handling', () => {
    const testOrSkip = runIntegrationTests ? it : it.skip;

    testOrSkip('should handle invalid folder ID', async () => {
      const startDate = new Date();
      const endDate = new Date();
      const invalidFolderId = 'invalid-folder-id-12345';

      await expect(
        outlookService.retrieveEmails(invalidFolderId, startDate, endDate, 10, 'both')
      ).rejects.toThrow();

      console.log('\n✅ Invalid folder ID properly rejected');
    }, 30000);

    testOrSkip('should handle date range with no emails', async () => {
      const folders = await outlookService.listMailFolders();
      const inbox = folders.find(f => f.displayName === 'Inbox');

      if (!inbox) {
        console.log('\n⚠️  Inbox folder not found, skipping test');
        return;
      }

      // Use a date range far in the future
      const startDate = new Date('2099-01-01');
      const endDate = new Date('2099-12-31');

      const emails = await outlookService.retrieveEmails(inbox.id, startDate, endDate, 10, 'both');

      console.log(`\n📭 Future date range returned ${emails.length} emails (expected 0)`);
      expect(Array.isArray(emails)).toBe(true);
    }, 30000);
  });
});

/**
 * To run only these integration tests:
 * npm test -- outlookService.integration.test.ts
 * 
 * To run with verbose output:
 * npm test -- outlookService.integration.test.ts --verbose
 */
