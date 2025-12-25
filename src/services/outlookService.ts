import * as vscode from 'vscode';
import { Client } from '@microsoft/microsoft-graph-client';
import { AuthenticationProvider } from '@microsoft/microsoft-graph-client';
import { Email, UserProfile, ExtendedUserProfile, MailFolder, ManagerProfile } from '../types';
import { SettingsManager } from './settingsManager';

class CustomAuthProvider implements AuthenticationProvider {
    private accessToken: string;

    constructor(accessToken: string) {
        this.accessToken = accessToken;
    }

    public async getAccessToken(): Promise<string> {
        return this.accessToken;
    }
}

export class OutlookService {
    private client: Client | null = null;
    private settingsManager: SettingsManager;

    constructor(settingsManager: SettingsManager) {
        this.settingsManager = settingsManager;
    }

    private initializeClient(): void {
        const settings = this.settingsManager.getSettings();
        if (!settings.accessToken) {
            throw new Error('Access token not configured. Please set your access token in settings.');
        }

        const authProvider = new CustomAuthProvider(settings.accessToken);
        this.client = Client.init({
            authProvider: async (done: (error: any, token: string | null) => void) => {
                try {
                    const token = await authProvider.getAccessToken();
                    done(null, token);
                } catch (error) {
                    done(error as Error, null);
                }
            }
        });
    }

    private ensureClient(): Client {
        if (!this.client) {
            this.initializeClient();
        }
        return this.client!;
    }

    /**
     * Get the current user's profile
     */
    public async getUserProfile(): Promise<UserProfile> {
        try {
            const client = this.ensureClient();
            const response = await client.api('/me')
                .select('id,displayName,mail,userPrincipalName,jobTitle,department,officeLocation')
                .get();

            return {
                id: response.id,
                displayName: response.displayName || 'Unknown User',
                mail: response.mail || response.userPrincipalName || 'Unknown',
                userPrincipalName: response.userPrincipalName,
                jobTitle: response.jobTitle,
                department: response.department,
                officeLocation: response.officeLocation
            };
        } catch (error) {
            throw new Error(`Failed to fetch user profile: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    /**
     * Get extended user profile including manager, peers, and direct reports
     */
    public async getExtendedUserProfile(): Promise<ExtendedUserProfile> {
        try {
            const client = this.ensureClient();
            const userProfile = await this.getUserProfile();

            const extendedProfile: ExtendedUserProfile = { ...userProfile };

            // Get manager
            try {
                const managerResponse = await client.api('/me/manager')
                    .select('id,displayName,mail,userPrincipalName,jobTitle,department')
                    .get();
                
                extendedProfile.manager = {
                    id: managerResponse.id,
                    displayName: managerResponse.displayName,
                    mail: managerResponse.mail,
                    userPrincipalName: managerResponse.userPrincipalName,
                    jobTitle: managerResponse.jobTitle,
                    department: managerResponse.department
                };

                // Get peers (colleagues under the same manager)
                try {
                    const peersResponse = await client.api(`/users/${extendedProfile.manager.id}/directReports`)
                        .select('id,displayName,mail,userPrincipalName,jobTitle')
                        .get();
                    
                    extendedProfile.peers = peersResponse.value
                        .filter((peer: any) => peer.id !== userProfile.id)
                        .map((peer: any) => ({
                            id: peer.id,
                            displayName: peer.displayName,
                            mail: peer.mail,
                            userPrincipalName: peer.userPrincipalName,
                            jobTitle: peer.jobTitle
                        }));
                } catch (error) {
                    console.warn('Failed to fetch peers:', error);
                }
            } catch (error) {
                console.warn('Failed to fetch manager:', error);
            }

            // Get direct reports
            try {
                const reportsResponse = await client.api('/me/directReports')
                    .select('id,displayName,mail,userPrincipalName,jobTitle')
                    .get();
                
                extendedProfile.directReports = reportsResponse.value.map((report: any) => ({
                    id: report.id,
                    displayName: report.displayName,
                    mail: report.mail,
                    userPrincipalName: report.userPrincipalName,
                    jobTitle: report.jobTitle
                }));
            } catch (error) {
                console.warn('Failed to fetch direct reports:', error);
            }

            return extendedProfile;
        } catch (error) {
            throw new Error(`Failed to fetch extended user profile: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    /**
     * List all mail folders
     */
    public async listMailFolders(): Promise<MailFolder[]> {
        try {
            const client = this.ensureClient();
            const folders: MailFolder[] = [];

            // Get root folders
            const response = await client.api('/me/mailFolders')
                .select('id,displayName,parentFolderId,childFolderCount,unreadItemCount,totalItemCount')
                .get();

            for (const folder of response.value) {
                folders.push({
                    id: folder.id,
                    displayName: folder.displayName,
                    parentFolderId: folder.parentFolderId,
                    childFolderCount: folder.childFolderCount,
                    unreadItemCount: folder.unreadItemCount,
                    totalItemCount: folder.totalItemCount
                });

                // Get child folders if any
                if (folder.childFolderCount > 0) {
                    const childFolders = await this.getChildFolders(folder.id);
                    folders.push(...childFolders);
                }
            }

            return folders;
        } catch (error) {
            throw new Error(`Failed to list mail folders: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    private async getChildFolders(parentFolderId: string): Promise<MailFolder[]> {
        try {
            const client = this.ensureClient();
            const folders: MailFolder[] = [];

            const response = await client.api(`/me/mailFolders/${parentFolderId}/childFolders`)
                .select('id,displayName,parentFolderId,childFolderCount,unreadItemCount,totalItemCount')
                .get();

            for (const folder of response.value) {
                folders.push({
                    id: folder.id,
                    displayName: folder.displayName,
                    parentFolderId: folder.parentFolderId,
                    childFolderCount: folder.childFolderCount,
                    unreadItemCount: folder.unreadItemCount,
                    totalItemCount: folder.totalItemCount
                });

                if (folder.childFolderCount > 0) {
                    const childFolders = await this.getChildFolders(folder.id);
                    folders.push(...childFolders);
                }
            }

            return folders;
        } catch (error) {
            console.warn(`Failed to get child folders for ${parentFolderId}:`, error);
            return [];
        }
    }

    /**
     * Retrieve emails based on options
     */
    public async retrieveEmails(
        folderId: string,
        startDate: Date,
        endDate: Date,
        maxCount: number,
        readFilter: 'read' | 'unread' | 'both' = 'both',
        progressCallback?: (retrieved: number, total: number) => void
    ): Promise<Email[]> {
        try {
            const client = this.ensureClient();
            const emails: Email[] = [];
            
            let filterQuery = `receivedDateTime ge ${startDate.toISOString()} and receivedDateTime le ${endDate.toISOString()}`;
            
            // Add read filter if specified
            if (readFilter === 'read') {
                filterQuery += ' and isRead eq true';
            } else if (readFilter === 'unread') {
                filterQuery += ' and isRead eq false';
            }
            // If 'both', no additional filter needed
            
            let nextLink: string | undefined = undefined;
            let isFirstRequest = true;

            while (emails.length < maxCount) {
                let request;
                
                if (isFirstRequest) {
                    request = client.api(`/me/mailFolders/${folderId}/messages`)
                        .select('id,subject,from,toRecipients,receivedDateTime,bodyPreview,body,hasAttachments,importance,isRead')
                        .filter(filterQuery)
                        .orderby('receivedDateTime DESC')
                        .top(Math.min(50, maxCount - emails.length));
                    isFirstRequest = false;
                } else if (nextLink) {
                    // Use the nextLink URL directly
                    request = client.api(nextLink);
                } else {
                    break;
                }

                const response: any = await request.get();

                for (const message of response.value) {
                    if (emails.length >= maxCount) {
                        break;
                    }

                    emails.push({
                        id: message.id,
                        subject: message.subject || '(No Subject)',
                        from: {
                            name: message.from?.emailAddress?.name || 'Unknown',
                            address: message.from?.emailAddress?.address || 'unknown@unknown.com'
                        },
                        recipients: (message.toRecipients || []).map((recipient: any) => ({
                            name: recipient.emailAddress?.name || 'Unknown',
                            address: recipient.emailAddress?.address || 'unknown@unknown.com'
                        })),
                        receivedDateTime: message.receivedDateTime,
                        bodyPreview: message.bodyPreview || '',
                        body: message.body?.content || '',
                        bodyContentType: message.body?.contentType === 'html' ? 'html' : 'text',
                        hasAttachments: message.hasAttachments,
                        importance: message.importance,
                        isRead: message.isRead
                    });
                }

                if (progressCallback) {
                    progressCallback(emails.length, maxCount);
                }

                // Check for nextLink
                nextLink = response['@odata.nextLink'];
                if (!nextLink || emails.length >= maxCount) {
                    break;
                }
            }

            return emails.slice(0, maxCount);
        } catch (error) {
            throw new Error(`Failed to retrieve emails: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    /**
     * Test the connection with current token
     */
    public async testConnection(): Promise<boolean> {
        try {
            await this.getUserProfile();
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Reset the client (useful when token is updated)
     */
    public resetClient(): void {
        this.client = null;
    }
}
