import * as vscode from 'vscode';
import { Client } from '@microsoft/microsoft-graph-client';
import { DeviceCodeCredential } from '@azure/identity';
import { TokenCredentialAuthenticationProvider } from '@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials';

interface Email {
    id: string;
    subject: string;
    from: string;
    receivedDateTime: string;
    bodyPreview: string;
}

interface UserProfile {
    displayName: string;
    mail: string;
    jobTitle?: string;
}

export function activate(context: vscode.ExtensionContext) {
    console.log('Outlook Mail Insight extension is now active!');

    let disposable = vscode.commands.registerCommand('outlook-mail-insight.analyzeEmails', async () => {
        try {
            await analyzeOutlookEmails();
        } catch (error) {
            vscode.window.showErrorMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
        }
    });

    context.subscriptions.push(disposable);
}

async function analyzeOutlookEmails() {
    // Show progress
    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: "Analyzing Outlook Emails",
        cancellable: false
    }, async (progress) => {
        try {
            // Step 1: Get Outlook emails
            progress.report({ increment: 0, message: "Fetching emails from Outlook..." });
            const emails = await getOutlookEmails();
            
            if (!emails || emails.length === 0) {
                vscode.window.showInformationMessage('No emails found to analyze.');
                return;
            }
            
            // Step 2: Get user profile
            progress.report({ increment: 25, message: "Fetching user profile..." });
            const userProfile = await getUserProfile();
            
            // Step 3: Build prompt and analyze with GitHub Copilot
            progress.report({ increment: 50, message: "Analyzing emails with AI..." });
            const summary = await analyzeEmailsWithCopilot(emails, userProfile);
            
            // Step 4: Show summary
            progress.report({ increment: 75, message: "Preparing summary..." });
            await showSummary(summary);
            
            progress.report({ increment: 100, message: "Complete!" });
        } catch (error) {
            throw error;
        }
    });
}

async function getOutlookEmails(): Promise<Email[]> {
    try {
        const credential = new DeviceCodeCredential({
            tenantId: 'common',
            clientId: '14d82eec-204b-4c2f-b7e8-296a70dab67e', // Microsoft Graph Command Line Tools (public client)
            userPromptCallback: (info) => {
                vscode.window.showInformationMessage(
                    `To authenticate, please visit: ${info.verificationUri} and enter code: ${info.userCode}`
                );
            }
        });

        const authProvider = new TokenCredentialAuthenticationProvider(credential, {
            scopes: ['https://graph.microsoft.com/.default']
        });

        const client = Client.initWithMiddleware({
            authProvider: authProvider
        });

        const response = await client.api('/me/messages')
            .top(10)
            .select('id,subject,from,receivedDateTime,bodyPreview')
            .orderby('receivedDateTime DESC')
            .get();

        return response.value.map((email: any) => ({
            id: email.id,
            subject: email.subject || 'No Subject',
            from: email.from?.emailAddress?.address || 'Unknown',
            receivedDateTime: email.receivedDateTime,
            bodyPreview: email.bodyPreview || ''
        }));
    } catch (error) {
        vscode.window.showErrorMessage('Failed to fetch emails. Please ensure you have the necessary permissions.');
        throw error;
    }
}

async function getUserProfile(): Promise<UserProfile> {
    try {
        const credential = new DeviceCodeCredential({
            tenantId: 'common',
            clientId: '14d82eec-204b-4c2f-b7e8-296a70dab67e',
            userPromptCallback: (info) => {
                // Authentication already done in getOutlookEmails
            }
        });

        const authProvider = new TokenCredentialAuthenticationProvider(credential, {
            scopes: ['https://graph.microsoft.com/.default']
        });

        const client = Client.initWithMiddleware({
            authProvider: authProvider
        });

        const response = await client.api('/me')
            .select('displayName,mail,jobTitle')
            .get();

        return {
            displayName: response.displayName || 'Unknown User',
            mail: response.mail || response.userPrincipalName || 'Unknown',
            jobTitle: response.jobTitle
        };
    } catch (error) {
        vscode.window.showErrorMessage('Failed to fetch user profile.');
        throw error;
    }
}

async function analyzeEmailsWithCopilot(emails: Email[], userProfile: UserProfile): Promise<string> {
    try {
        // Check if GitHub Copilot Chat extension is available
        const copilotExtension = vscode.extensions.getExtension('github.copilot-chat');
        
        if (!copilotExtension) {
            vscode.window.showWarningMessage('GitHub Copilot Chat extension is not installed. Using fallback analysis.');
            return generateFallbackSummary(emails, userProfile);
        }

        // Build the prompt with email data
        const prompt = buildPrompt(emails, userProfile);
        
        // Use VS Code's language model API (if available in newer versions)
        // For now, we'll use a fallback approach that works with current Copilot API
        const models = await vscode.lm.selectChatModels({
            vendor: 'copilot',
            family: 'gpt-4'
        });

        if (models.length === 0) {
            vscode.window.showWarningMessage('No language models available. Using fallback analysis.');
            return generateFallbackSummary(emails, userProfile);
        }

        const model = models[0];
        const messages = [
            vscode.LanguageModelChatMessage.User(prompt)
        ];

        const response = await model.sendRequest(messages, {}, new vscode.CancellationTokenSource().token);
        
        let result = '';
        for await (const fragment of response.text) {
            result += fragment;
        }

        return result || generateFallbackSummary(emails, userProfile);
    } catch (error) {
        vscode.window.showWarningMessage('Failed to use GitHub Copilot. Using fallback analysis.');
        return generateFallbackSummary(emails, userProfile);
    }
}

function buildPrompt(emails: Email[], userProfile: UserProfile): string {
    const emailList = emails.map((email, index) => {
        return `
Email ${index + 1}:
- Subject: ${email.subject}
- From: ${email.from}
- Received: ${new Date(email.receivedDateTime).toLocaleString()}
- Preview: ${email.bodyPreview}
`;
    }).join('\n');

    return `You are an email analysis assistant. Analyze the following emails for user ${userProfile.displayName} (${userProfile.mail})${userProfile.jobTitle ? `, ${userProfile.jobTitle}` : ''}.

${emailList}

Please analyze each email and:
1. Determine the priority level (High, Medium, Low) for each email based on:
   - Urgency indicators in subject/content
   - Sender importance
   - Action items or deadlines mentioned
   
2. Categorize each email (e.g., Action Required, Information, Meeting, etc.)

3. Generate a summary report that includes:
   - Total number of emails analyzed
   - Priority breakdown (how many High/Medium/Low priority)
   - Key action items that need immediate attention
   - General insights about the email patterns

Format the response in a clear, structured markdown format.`;
}

function generateFallbackSummary(emails: Email[], userProfile: UserProfile): string {
    const now = new Date();
    const recentEmails = emails.filter(email => {
        const emailDate = new Date(email.receivedDateTime);
        const hoursDiff = (now.getTime() - emailDate.getTime()) / (1000 * 60 * 60);
        return hoursDiff <= 24;
    });

    let summary = `# Email Analysis Summary for ${userProfile.displayName}\n\n`;
    summary += `**Analysis Date:** ${now.toLocaleString()}\n\n`;
    summary += `## Overview\n`;
    summary += `- Total emails analyzed: ${emails.length}\n`;
    summary += `- Emails received in last 24 hours: ${recentEmails.length}\n\n`;
    
    summary += `## Email Priority Assessment\n\n`;
    
    emails.forEach((email, index) => {
        // Simple heuristic-based priority
        let priority = 'Low';
        const subject = email.subject.toLowerCase();
        const preview = email.bodyPreview.toLowerCase();
        
        if (subject.includes('urgent') || subject.includes('important') || subject.includes('asap') || 
            preview.includes('urgent') || preview.includes('deadline')) {
            priority = 'High';
        } else if (subject.includes('meeting') || subject.includes('action') || subject.includes('review') ||
                   preview.includes('please') || preview.includes('need')) {
            priority = 'Medium';
        }
        
        summary += `### Email ${index + 1}: ${email.subject}\n`;
        summary += `- **Priority:** ${priority}\n`;
        summary += `- **From:** ${email.from}\n`;
        summary += `- **Received:** ${new Date(email.receivedDateTime).toLocaleString()}\n`;
        summary += `- **Preview:** ${email.bodyPreview.substring(0, 100)}...\n\n`;
    });
    
    const highPriority = emails.filter(e => {
        const text = (e.subject + ' ' + e.bodyPreview).toLowerCase();
        return text.includes('urgent') || text.includes('important') || text.includes('asap') || text.includes('deadline');
    }).length;
    
    summary += `## Summary\n`;
    summary += `- High Priority: ${highPriority}\n`;
    summary += `- Medium Priority: ${Math.floor(emails.length / 2)}\n`;
    summary += `- Low Priority: ${emails.length - highPriority - Math.floor(emails.length / 2)}\n\n`;
    summary += `**Note:** This is a fallback analysis. For AI-powered insights, please install and enable GitHub Copilot Chat extension.\n`;
    
    return summary;
}

async function showSummary(summary: string) {
    // Create a new document to show the summary
    const doc = await vscode.workspace.openTextDocument({
        content: summary,
        language: 'markdown'
    });
    
    await vscode.window.showTextDocument(doc, {
        preview: false,
        viewColumn: vscode.ViewColumn.One
    });
    
    vscode.window.showInformationMessage('Email analysis complete!');
}

export function deactivate() {}
