import { OutlookService } from '../outlookService';
import { SettingsManager } from '../settingsManager';
import { Client } from '@microsoft/microsoft-graph-client';

// Mock the dependencies
jest.mock('vscode');
jest.mock('../settingsManager');
jest.mock('@microsoft/microsoft-graph-client');

describe('OutlookService', () => {
  let outlookService: OutlookService;
  let mockSettingsManager: jest.Mocked<SettingsManager>;
  let mockClient: any;
  let mockApi: any;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Create mock settings manager
    mockSettingsManager = {
      getSettings: jest.fn().mockReturnValue({
        accessToken: 'test-token-12345',
        importantFreeText: '',
        importantHints: [],
        notImportantHints: []
      }),
      saveSettings: jest.fn(),
      hasAccessToken: jest.fn().mockReturnValue(true),
      addPriorityHint: jest.fn(),
      removePriorityHint: jest.fn(),
      updatePriorityHint: jest.fn()
    } as any;

    // Create mock API chain
    mockApi = {
      select: jest.fn().mockReturnThis(),
      filter: jest.fn().mockReturnThis(),
      orderby: jest.fn().mockReturnThis(),
      top: jest.fn().mockReturnThis(),
      get: jest.fn()
    };

    // Create mock client
    mockClient = {
      api: jest.fn().mockReturnValue(mockApi)
    };

    // Mock Client.init to return our mock client
    (Client.init as jest.Mock) = jest.fn().mockReturnValue(mockClient);

    // Create service instance
    outlookService = new OutlookService(mockSettingsManager);
  });

  describe('getUserProfile', () => {
    it('should successfully fetch user profile', async () => {
      const mockUserData = {
        id: 'user-123',
        displayName: 'John Doe',
        mail: 'john.doe@example.com',
        userPrincipalName: 'john.doe@example.com',
        jobTitle: 'Software Engineer',
        department: 'Engineering',
        officeLocation: 'Building 42'
      };

      mockApi.get.mockResolvedValue(mockUserData);

      const result = await outlookService.getUserProfile();

      expect(mockClient.api).toHaveBeenCalledWith('/me');
      expect(mockApi.select).toHaveBeenCalledWith('id,displayName,mail,userPrincipalName,jobTitle,department,officeLocation');
      expect(result).toEqual({
        id: 'user-123',
        displayName: 'John Doe',
        mail: 'john.doe@example.com',
        userPrincipalName: 'john.doe@example.com',
        jobTitle: 'Software Engineer',
        department: 'Engineering',
        officeLocation: 'Building 42'
      });
    });

    it('should handle missing optional fields', async () => {
      const mockUserData = {
        id: 'user-123',
        userPrincipalName: 'john.doe@example.com'
      };

      mockApi.get.mockResolvedValue(mockUserData);

      const result = await outlookService.getUserProfile();

      expect(result.displayName).toBe('Unknown User');
      expect(result.mail).toBe('john.doe@example.com');
    });

    it('should throw error when access token is missing', async () => {
      mockSettingsManager.getSettings.mockReturnValue({
        accessToken: '',
        importantFreeText: '',
        importantHints: [],
        notImportantHints: []
      });

      const newService = new OutlookService(mockSettingsManager);

      await expect(newService.getUserProfile()).rejects.toThrow('Access token not configured');
    });

    it('should throw error when API call fails', async () => {
      mockApi.get.mockRejectedValue(new Error('API Error'));

      await expect(outlookService.getUserProfile()).rejects.toThrow('Failed to fetch user profile');
    });
  });

  describe('getExtendedUserProfile', () => {
    it('should fetch extended profile with manager, peers, and direct reports', async () => {
      const mockUserData = {
        id: 'user-123',
        displayName: 'John Doe',
        mail: 'john.doe@example.com',
        userPrincipalName: 'john.doe@example.com',
        jobTitle: 'Software Engineer',
        department: 'Engineering',
        officeLocation: 'Building 42'
      };

      const mockManagerData = {
        id: 'manager-456',
        displayName: 'Jane Manager',
        mail: 'jane.manager@example.com',
        userPrincipalName: 'jane.manager@example.com',
        jobTitle: 'Engineering Manager',
        department: 'Engineering'
      };

      const mockPeersData = {
        value: [
          {
            id: 'user-123',
            displayName: 'John Doe',
            mail: 'john.doe@example.com',
            userPrincipalName: 'john.doe@example.com',
            jobTitle: 'Software Engineer'
          },
          {
            id: 'peer-789',
            displayName: 'Alice Peer',
            mail: 'alice.peer@example.com',
            userPrincipalName: 'alice.peer@example.com',
            jobTitle: 'Senior Engineer'
          }
        ]
      };

      const mockDirectReportsData = {
        value: [
          {
            id: 'report-101',
            displayName: 'Bob Junior',
            mail: 'bob.junior@example.com',
            userPrincipalName: 'bob.junior@example.com',
            jobTitle: 'Junior Engineer'
          }
        ]
      };

      mockApi.get
        .mockResolvedValueOnce(mockUserData)
        .mockResolvedValueOnce(mockManagerData)
        .mockResolvedValueOnce(mockPeersData)
        .mockResolvedValueOnce(mockDirectReportsData);

      const result = await outlookService.getExtendedUserProfile();

      expect(result.id).toBe('user-123');
      expect(result.manager).toEqual({
        id: 'manager-456',
        displayName: 'Jane Manager',
        mail: 'jane.manager@example.com',
        userPrincipalName: 'jane.manager@example.com',
        jobTitle: 'Engineering Manager',
        department: 'Engineering'
      });
      expect(result.peers).toHaveLength(1);
      expect(result.peers![0].id).toBe('peer-789');
      expect(result.directReports).toHaveLength(1);
      expect(result.directReports![0].id).toBe('report-101');
    });

    it('should handle missing manager gracefully', async () => {
      // Suppress expected console.warn messages
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      const mockUserData = {
        id: 'user-123',
        displayName: 'John Doe',
        mail: 'john.doe@example.com',
        userPrincipalName: 'john.doe@example.com',
        jobTitle: 'Software Engineer',
        department: 'Engineering',
        officeLocation: 'Building 42'
      };

      const mockDirectReportsData = {
        value: []
      };

      mockApi.get
        .mockResolvedValueOnce(mockUserData)
        .mockRejectedValueOnce(new Error('Manager not found'))
        .mockResolvedValueOnce(mockDirectReportsData);

      const result = await outlookService.getExtendedUserProfile();

      expect(result.manager).toBeUndefined();
      expect(result.peers).toBeUndefined();
      expect(result.directReports).toEqual([]);
      
      // Verify console.warn was called for the expected error
      expect(consoleWarnSpy).toHaveBeenCalledWith('Failed to fetch manager:', expect.any(Error));
      
      consoleWarnSpy.mockRestore();
    });
  });

  describe('listMailFolders', () => {
    it('should fetch all mail folders including child folders', async () => {
      const mockFoldersData = {
        value: [
          {
            id: 'inbox-123',
            displayName: 'Inbox',
            parentFolderId: null,
            childFolderCount: 1,
            unreadItemCount: 5,
            totalItemCount: 100
          },
          {
            id: 'sent-456',
            displayName: 'Sent Items',
            parentFolderId: null,
            childFolderCount: 0,
            unreadItemCount: 0,
            totalItemCount: 50
          }
        ]
      };

      const mockChildFoldersData = {
        value: [
          {
            id: 'archive-789',
            displayName: 'Archive',
            parentFolderId: 'inbox-123',
            childFolderCount: 0,
            unreadItemCount: 0,
            totalItemCount: 25
          }
        ]
      };

      mockApi.get
        .mockResolvedValueOnce(mockFoldersData)
        .mockResolvedValueOnce(mockChildFoldersData);

      const result = await outlookService.listMailFolders();

      expect(result).toHaveLength(3);
      expect(result[0].displayName).toBe('Inbox');
      expect(result[1].displayName).toBe('Archive');
      expect(result[2].displayName).toBe('Sent Items');
    });

    it('should handle API errors', async () => {
      mockApi.get.mockRejectedValue(new Error('API Error'));

      await expect(outlookService.listMailFolders()).rejects.toThrow('Failed to list mail folders');
    });
  });

  describe('retrieveEmails', () => {
    it('should retrieve emails with pagination', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      const folderId = 'inbox-123';

      const mockEmailsPage1 = {
        value: [
          {
            id: 'email-1',
            subject: 'Test Email 1',
            from: { emailAddress: { name: 'Sender 1', address: 'sender1@example.com' } },
            toRecipients: [{ emailAddress: { name: 'Recipient 1', address: 'recipient1@example.com' } }],
            receivedDateTime: '2024-01-15T10:00:00Z',
            bodyPreview: 'Email 1 preview',
            body: { content: 'Email 1 body', contentType: 'html' },
            hasAttachments: false,
            importance: 'normal'
          },
          {
            id: 'email-2',
            subject: 'Test Email 2',
            from: { emailAddress: { name: 'Sender 2', address: 'sender2@example.com' } },
            toRecipients: [{ emailAddress: { name: 'Recipient 2', address: 'recipient2@example.com' } }],
            receivedDateTime: '2024-01-16T11:00:00Z',
            bodyPreview: 'Email 2 preview',
            body: { content: 'Email 2 body', contentType: 'text' },
            hasAttachments: true,
            importance: 'high'
          }
        ],
        '@odata.nextLink': null
      };

      mockApi.get.mockResolvedValue(mockEmailsPage1);

      const result = await outlookService.retrieveEmails(folderId, startDate, endDate, 10, 'both');

      expect(result).toHaveLength(2);
      expect(result[0].subject).toBe('Test Email 1');
      expect(result[0].bodyContentType).toBe('html');
      expect(result[1].subject).toBe('Test Email 2');
      expect(result[1].bodyContentType).toBe('text');
      expect(mockApi.filter).toHaveBeenCalledWith(
        `receivedDateTime ge ${startDate.toISOString()} and receivedDateTime le ${endDate.toISOString()}`
      );
      expect(mockApi.orderby).toHaveBeenCalledWith('receivedDateTime DESC');
      expect(mockApi.top).toHaveBeenCalledWith(10);
    });

    it('should call progress callback during retrieval', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      const folderId = 'inbox-123';
      const progressCallback = jest.fn();

      const mockEmailsData = {
        value: [
          {
            id: 'email-1',
            subject: 'Test Email',
            from: { emailAddress: { name: 'Sender', address: 'sender@example.com' } },
            toRecipients: [],
            receivedDateTime: '2024-01-15T10:00:00Z',
            bodyPreview: 'Preview',
            body: { content: 'Body' },
            hasAttachments: false,
            importance: 'normal'
          }
        ],
        '@odata.nextLink': null
      };

      mockApi.get.mockResolvedValue(mockEmailsData);

      await outlookService.retrieveEmails(folderId, startDate, endDate, 10, 'both', progressCallback);

      expect(progressCallback).toHaveBeenCalledWith(1, 10);
    });

    it('should handle emails with missing fields', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      const folderId = 'inbox-123';

      const mockEmailsData = {
        value: [
          {
            id: 'email-1',
            from: {},
            toRecipients: [],
            receivedDateTime: '2024-01-15T10:00:00Z',
            hasAttachments: false,
            importance: 'normal'
          }
        ],
        '@odata.nextLink': null
      };

      mockApi.get.mockResolvedValue(mockEmailsData);

      const result = await outlookService.retrieveEmails(folderId, startDate, endDate, 10, 'both');

      expect(result[0].subject).toBe('(No Subject)');
      expect(result[0].from.name).toBe('Unknown');
      expect(result[0].bodyPreview).toBe('');
    });

    it('should respect maxCount limit', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      const folderId = 'inbox-123';

      const mockEmailsData = {
        value: Array.from({ length: 50 }, (_, i) => ({
          id: `email-${i}`,
          subject: `Email ${i}`,
          from: { emailAddress: { name: 'Sender', address: 'sender@example.com' } },
          toRecipients: [],
          receivedDateTime: '2024-01-15T10:00:00Z',
          bodyPreview: 'Preview',
          body: { content: 'Body' },
          hasAttachments: false,
          importance: 'normal'
        })),
        '@odata.nextLink': '/me/messages?$skip=50'
      };

      mockApi.get.mockResolvedValue(mockEmailsData);

      const result = await outlookService.retrieveEmails(folderId, startDate, endDate, 30, 'both');

      expect(result).toHaveLength(30);
    });

    it('should throw error on API failure', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      const folderId = 'inbox-123';

      mockApi.get.mockRejectedValue(new Error('API Error'));

      await expect(
        outlookService.retrieveEmails(folderId, startDate, endDate, 10, 'both')
      ).rejects.toThrow('Failed to retrieve emails');
    });
  });

  describe('testConnection', () => {
    it('should return true when connection is successful', async () => {
      const mockUserData = {
        id: 'user-123',
        displayName: 'John Doe',
        mail: 'john.doe@example.com',
        userPrincipalName: 'john.doe@example.com'
      };

      mockApi.get.mockResolvedValue(mockUserData);

      const result = await outlookService.testConnection();

      expect(result).toBe(true);
    });

    it('should return false when connection fails', async () => {
      mockApi.get.mockRejectedValue(new Error('Connection failed'));

      const result = await outlookService.testConnection();

      expect(result).toBe(false);
    });
  });

  describe('resetClient', () => {
    it('should reset the client instance', () => {
      // First call to initialize client
      mockApi.get.mockResolvedValue({
        id: 'user-123',
        displayName: 'John Doe',
        mail: 'john.doe@example.com',
        userPrincipalName: 'john.doe@example.com'
      });

      outlookService.getUserProfile();
      
      outlookService.resetClient();

      // After reset, next call should initialize a new client
      outlookService.getUserProfile();

      expect(Client.init).toHaveBeenCalledTimes(2);
    });
  });

  describe('Client initialization', () => {
    it('should initialize client only once for multiple calls', async () => {
      const mockUserData = {
        id: 'user-123',
        displayName: 'John Doe',
        mail: 'john.doe@example.com',
        userPrincipalName: 'john.doe@example.com'
      };

      mockApi.get.mockResolvedValue(mockUserData);

      await outlookService.getUserProfile();
      await outlookService.getUserProfile();

      expect(Client.init).toHaveBeenCalledTimes(1);
    });

    it('should use access token from settings manager', async () => {
      const mockUserData = {
        id: 'user-123',
        displayName: 'John Doe',
        mail: 'john.doe@example.com',
        userPrincipalName: 'john.doe@example.com'
      };

      mockApi.get.mockResolvedValue(mockUserData);

      await outlookService.getUserProfile();

      expect(mockSettingsManager.getSettings).toHaveBeenCalled();
      expect(Client.init).toHaveBeenCalledWith(
        expect.objectContaining({
          authProvider: expect.any(Function)
        })
      );
    });
  });
});
