import * as vscode from 'vscode';
import { Email, EmailAnalysisResult } from '../types';

export class SidebarViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'mailInsights.sidebarView';
    private _view?: vscode.WebviewView;
    private _emails: Email[] = [];
    private _analyses: Map<string, EmailAnalysisResult> = new Map();

    constructor(
        private readonly _extensionUri: vscode.Uri,
    ) { }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };

        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

        webviewView.webview.onDidReceiveMessage(async (data: any) => {
            switch (data.command) {
                case 'emailClicked':
                    await this.showEmailDetails(data.emailId);
                    break;
                case 'openSettings':
                    await vscode.commands.executeCommand('mailInsights.openSettings');
                    break;
                case 'launchAnalysis':
                    await vscode.commands.executeCommand('mailInsights.launchAnalysis');
                    break;
            }
        });

        // Show welcome message initially
        this.showWelcome();
    }

    public showWelcome() {
        if (this._view) {
            this._view.webview.postMessage({ command: 'showWelcome' });
        }
    }

    public showLoading(message: string) {
        if (this._view) {
            this._view.webview.postMessage({ command: 'showLoading', message });
        }
    }

    public updateProgress(step: string, progress: number, message: string) {
        if (this._view) {
            this._view.webview.postMessage({ 
                command: 'updateProgress', 
                step, 
                progress, 
                message 
            });
        }
    }

    public showEmails(emails: Email[], analyses?: EmailAnalysisResult[]) {
        this._emails = emails;
        
        const hasAnalysis = !!analyses && analyses.length > 0;
        
        if (analyses) {
            this._analyses.clear();
            analyses.forEach(analysis => {
                this._analyses.set(analysis.emailId, analysis);
            });
        }

        if (this._view) {
            const emailsWithAnalysis = emails.map(email => ({
                email,
                analysis: this._analyses.get(email.id)
            }));

            this._view.webview.postMessage({ 
                command: 'showEmails', 
                emails: emailsWithAnalysis,
                hasAnalysis // Pass flag to indicate whether to group by priority
            });
        }
    }

    public showError(error: string) {
        if (this._view) {
            this._view.webview.postMessage({ command: 'showError', error });
        }
    }

    private async showEmailDetails(emailId: string) {
        const email = this._emails.find(e => e.id === emailId);
        const analysis = this._analyses.get(emailId);

        if (!email) {
            vscode.window.showErrorMessage('Email not found');
            return;
        }

        // Create content for the email details
        let content = `# ${email.subject}\n\n`;
        content += `**From:** ${email.from.name} <${email.from.address}>\n\n`;
        content += `**To:** ${email.recipients.map(r => `${r.name} <${r.address}>`).join(', ')}\n\n`;
        content += `**Received:** ${new Date(email.receivedDateTime).toLocaleString()}\n\n`;
        
        if (analysis) {
            content += `---\n\n`;
            content += `## AI Analysis\n\n`;
            content += `**Priority:** ${analysis.priority.toUpperCase()}\n\n`;
            content += `**Category:** ${analysis.category}\n\n`;
            
            if (analysis.actionItems && analysis.actionItems.length > 0) {
                content += `**Action Items:**\n`;
                analysis.actionItems.forEach(item => {
                    content += `- ${item}\n`;
                });
                content += `\n`;
            }

            content += `**Summary:** ${analysis.summary}\n\n`;
            content += `**Reasoning:** ${analysis.reasoning}\n\n`;
        }

        // If body is HTML, show in webview panel; otherwise show in markdown editor
        if (email.bodyContentType === 'html' && email.body) {
            // Create a webview panel to display HTML content
            const panel = vscode.window.createWebviewPanel(
                'emailContent',
                `Email: ${email.subject}`,
                vscode.ViewColumn.One,
                {
                    enableScripts: true,
                    retainContextWhenHidden: false
                }
            );

            // Handle messages from webview
            panel.webview.onDidReceiveMessage(
                async (message) => {
                    if (message.command === 'formatContent') {
                        await vscode.commands.executeCommand('mailInsights.aiFormatEmail', email.body);
                    }
                },
                undefined
            );

            // Build HTML content with email metadata
            panel.webview.html = this._getEmailHtmlContent(email, analysis, content, panel.webview);
        } else {
            // Fallback to markdown for text content
            content += `---\n\n`;
            content += `## Email Content\n\n`;
            
            const bodyText = this.stripHtml(email.body || email.bodyPreview);
            content += bodyText;

            const doc = await vscode.workspace.openTextDocument({
                content: content,
                language: 'markdown'
            });

            await vscode.window.showTextDocument(doc, {
                preview: true,
                viewColumn: vscode.ViewColumn.One
            });
        }
    }

    private stripHtml(html: string): string {
        let text = html.replace(/<[^>]*>/g, ' ');
        text = text.replace(/&nbsp;/g, ' ');
        text = text.replace(/&amp;/g, '&');
        text = text.replace(/&lt;/g, '<');
        text = text.replace(/&gt;/g, '>');
        text = text.replace(/&quot;/g, '"');
        text = text.replace(/&#39;/g, "'");
        text = text.replace(/\s+/g, ' ').trim();
        return text;
    }

    private _getEmailHtmlContent(email: Email, analysis: EmailAnalysisResult | undefined, markdownContent: string, webview: vscode.Webview): string {
        // Convert markdown metadata to HTML
        const metadataHtml = markdownContent
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>');

        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline';">
            <title>Email: ${this.escapeHtml(email.subject)}</title>
            <style>
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
                    line-height: 1.6;
                    padding: 20px;
                    max-width: 900px;
                    margin: 0 auto;
                    color: var(--vscode-editor-foreground);
                    background-color: var(--vscode-editor-background);
                }
                .email-header {
                    border-bottom: 2px solid var(--vscode-panel-border);
                    padding-bottom: 15px;
                    margin-bottom: 20px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                .format-button {
                    padding: 8px 16px;
                    background-color: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 13px;
                }
                .format-button:hover {
                    background-color: var(--vscode-button-hoverBackground);
                }
                .email-metadata {
                    background-color: var(--vscode-editor-inactiveSelectionBackground);
                    padding: 15px;
                    border-radius: 5px;
                    margin-bottom: 20px;
                    border-left: 4px solid var(--vscode-focusBorder);
                }
                .email-body {
                    border-top: 1px solid var(--vscode-panel-border);
                    padding-top: 20px;
                }
                h1 {
                    margin: 0 0 10px 0;
                    color: var(--vscode-editor-foreground);
                    font-size: 1.5em;
                }
                .metadata-row {
                    margin: 5px 0;
                }
                strong {
                    color: var(--vscode-textLink-foreground);
                }
                .priority-critical {
                    color: #cc0000;
                    font-weight: bold;
                }
                .priority-high {
                    color: #f85149;
                    font-weight: bold;
                }
                .priority-medium {
                    color: #d29922;
                    font-weight: bold;
                }
                .priority-low {
                    color: #8b949e;
                }
                .priority-minimal {
                    color: #6e7681;
                }
            </style>
        </head>
        <body>
            <div class="email-header">
                <h1>${this.escapeHtml(email.subject)}</h1>
                <button class="format-button" onclick="formatContent()">✨ AI Format</button>
            </div>
            ${analysis ? `
            <div class="email-metadata">
                <div class="metadata-row"><strong>Priority:</strong> <span class="priority-${analysis.priority}">${analysis.priority.toUpperCase()}</span></div>
                <div class="metadata-row"><strong>Category:</strong> ${this.escapeHtml(analysis.category)}</div>
                ${analysis.actionItems.length > 0 ? `<div class="metadata-row"><strong>Action Items:</strong><br>${analysis.actionItems.map(item => `• ${this.escapeHtml(item)}`).join('<br>')}</div>` : ''}
                <div class="metadata-row"><strong>Summary:</strong> ${this.escapeHtml(analysis.summary)}</div>
                <div class="metadata-row"><strong>Reasoning:</strong> ${this.escapeHtml(analysis.reasoning)}</div>
            </div>
            ` : ''}
            <div class="email-body">
                ${email.body}
            </div>
            <script>
                const vscode = acquireVsCodeApi();
                function formatContent() {
                    vscode.postMessage({ command: 'formatContent' });
                }
            </script>
        </body>
        </html>`;
    }

    private escapeHtml(text: string): string {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    private _getHtmlForWebview(webview: vscode.Webview) {
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Mail Insights</title>
            <style>
                body {
                    padding: 0;
                    color: var(--vscode-foreground);
                    font-family: var(--vscode-font-family);
                    font-size: var(--vscode-font-size);
                    margin: 0;
                }
                .progress-banner {
                    display: none;
                    background-color: var(--vscode-editor-background);
                    border-bottom: 1px solid var(--vscode-panel-border);
                    padding: 10px;
                    position: sticky;
                    top: 0;
                    z-index: 1000;
                }
                .progress-banner.visible {
                    display: block;
                }
                .progress-banner p {
                    margin: 0 0 8px 0;
                    font-size: 0.9em;
                }
                #content {
                    padding: 10px;
                }
                .fold-controls {
                    display: flex;
                    gap: 8px;
                    margin-bottom: 10px;
                    padding: 8px;
                    background-color: var(--vscode-editor-background);
                    border-bottom: 1px solid var(--vscode-panel-border);
                }
                .fold-button {
                    padding: 4px 8px;
                    background-color: var(--vscode-button-secondaryBackground);
                    color: var(--vscode-button-secondaryForeground);
                    border: none;
                    border-radius: 3px;
                    cursor: pointer;
                    font-size: 0.85em;
                }
                .fold-button:hover {
                    background-color: var(--vscode-button-secondaryHoverBackground);
                }
                .welcome {
                    padding: 20px;
                }
                .welcome h1 {
                    color: var(--vscode-foreground);
                    font-size: 20px;
                    font-weight: 400;
                    margin: 0 0 8px 0;
                }
                .welcome-subtitle {
                    color: var(--vscode-descriptionForeground);
                    font-size: 13px;
                    margin: 0 0 24px 0;
                }
                .welcome-section {
                    margin-bottom: 24px;
                }
                .welcome-section h2 {
                    font-size: 13px;
                    font-weight: 600;
                    color: var(--vscode-foreground);
                    margin: 0 0 12px 0;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                .guide-step {
                    margin-bottom: 16px;
                    padding-left: 24px;
                    position: relative;
                }
                .guide-step::before {
                    content: attr(data-step);
                    position: absolute;
                    left: 0;
                    top: 0;
                    width: 18px;
                    height: 18px;
                    border-radius: 50%;
                    background-color: var(--vscode-textLink-foreground);
                    color: var(--vscode-editor-background);
                    font-size: 11px;
                    font-weight: 600;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    line-height: 18px;
                    text-align: center;
                }
                .guide-step-title {
                    font-weight: 600;
                    color: var(--vscode-foreground);
                    font-size: 13px;
                    margin: 0 0 4px 0;
                }
                .guide-step-desc {
                    color: var(--vscode-descriptionForeground);
                    font-size: 12px;
                    line-height: 1.5;
                    margin: 0;
                }
                .welcome-actions {
                    margin-top: 20px;
                    display: flex;
                    gap: 8px;
                }
                .action-button {
                    padding: 6px 14px;
                    font-size: 13px;
                    border: none;
                    border-radius: 2px;
                    cursor: pointer;
                    font-family: var(--vscode-font-family);
                }
                .action-button.primary {
                    background-color: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                }
                .action-button.primary:hover {
                    background-color: var(--vscode-button-hoverBackground);
                }
                .action-button.secondary {
                    background-color: var(--vscode-button-secondaryBackground);
                    color: var(--vscode-button-secondaryForeground);
                }
                .action-button.secondary:hover {
                    background-color: var(--vscode-button-secondaryHoverBackground);
                }
                .loading {
                    text-align: center;
                    padding: 20px;
                }
                .progress-container {
                    width: 100%;
                    background-color: var(--vscode-progressBar-background);
                    height: 20px;
                    border-radius: 10px;
                    margin: 10px 0;
                    overflow: hidden;
                }
                .progress-bar {
                    height: 100%;
                    background-color: var(--vscode-progressBar-background);
                    transition: width 0.3s ease;
                }
                .email-list {
                    margin-top: 10px;
                }
                .priority-group {
                    margin-bottom: 8px;
                }
                .priority-section {
                    margin-bottom: 10px;
                }
                .priority-header {
                    font-weight: bold;
                    padding: 6px 8px;
                    margin-bottom: 4px;
                    cursor: pointer;
                    user-select: none;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    border-bottom: 1px solid var(--vscode-panel-border);
                    position: relative;
                }
                .priority-header:hover {
                    background-color: var(--vscode-list-hoverBackground);
                }
                .count-badge {
                    display: inline-block;
                    min-width: 28px;
                    text-align: center;
                    font-family: monospace;
                    font-size: 0.9em;
                    font-weight: bold;
                    color: var(--vscode-badge-foreground);
                    background-color: var(--vscode-badge-background);
                    padding: 2px 6px;
                    border-radius: 10px;
                }
                .group-title {
                    flex: 1;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    min-width: 0;
                }
                .group-chevron {
                    transition: transform 0.2s ease;
                    font-size: 0.8em;
                }
                .group-chevron.collapsed {
                    transform: rotate(-90deg);
                }
                .group-content {
                    max-height: 5000px;
                    overflow: hidden;
                    transition: max-height 0.3s ease;
                }
                .group-content.collapsed {
                    max-height: 0;
                }
                .group-meta {
                    color: var(--vscode-descriptionForeground);
                    font-weight: normal;
                    font-size: 0.85em;
                    margin-left: auto;
                    font-family: monospace;
                    white-space: nowrap;
                }
                .priority-critical {
                    background-color: transparent;
                    border-left: 3px solid #cc0000;
                }
                .priority-high {
                    background-color: transparent;
                    border-left: 3px solid #ff0000;
                }
                .priority-medium {
                    background-color: transparent;
                    border-left: 3px solid #ffa500;
                }
                .priority-low {
                    background-color: transparent;
                    border-left: 3px solid #008000;
                }
                .priority-minimal {
                    background-color: transparent;
                    border-left: 3px solid #808080;
                }
                .subject-group {
                    margin-bottom: 6px;
                    margin-left: 10px;
                }
                .subject-header {
                    font-weight: 600;
                    padding: 4px 8px;
                    margin-bottom: 4px;
                    background-color: transparent;
                    font-size: 0.95em;
                    cursor: pointer;
                    user-select: none;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    border-left: 2px solid var(--vscode-focusBorder);
                }
                .subject-header:hover {
                    background-color: var(--vscode-list-hoverBackground);
                }
                .subject-count {
                    color: var(--vscode-descriptionForeground);
                    font-weight: 600;
                    font-size: 0.9em;
                    font-family: monospace;
                    white-space: nowrap;
                    margin-left: auto;
                }
                .email-item {
                    padding: 10px;
                    margin: 5px 0;
                    border: 1px solid var(--vscode-panel-border);
                    border-radius: 4px;
                    cursor: pointer;
                    transition: background-color 0.2s;
                    display: flex;
                    gap: 8px;
                    align-items: flex-start;
                }
                .read-indicator {
                    width: 10px;
                    height: 10px;
                    border-radius: 50%;
                    flex-shrink: 0;
                    margin-top: 5px;
                }
                .read-indicator.unread {
                    background-color: var(--vscode-charts-blue);
                    box-shadow: 0 0 4px var(--vscode-charts-blue);
                }
                .read-indicator.read {
                    border: 1px solid var(--vscode-descriptionForeground);
                    background-color: transparent;
                }
                .email-content {
                    flex: 1;
                    min-width: 0;
                }
                .email-item:hover {
                    background-color: var(--vscode-list-hoverBackground);
                }
                .email-subject {
                    font-weight: bold;
                    margin-bottom: 5px;
                }
                .email-subject.unread {
                    font-weight: 700;
                    color: var(--vscode-textLink-activeForeground);
                }
                .email-from {
                    font-size: 0.9em;
                    color: var(--vscode-descriptionForeground);
                }
                .email-date {
                    font-size: 0.8em;
                    color: var(--vscode-descriptionForeground);
                    margin-top: 5px;
                }
                .email-category {
                    display: inline-block;
                    padding: 2px 8px;
                    border-radius: 3px;
                    font-size: 0.8em;
                    margin-top: 5px;
                    background-color: var(--vscode-badge-background);
                    color: var(--vscode-badge-foreground);
                }
                .error {
                    color: var(--vscode-errorForeground);
                    padding: 10px;
                    border: 1px solid var(--vscode-errorForeground);
                    border-radius: 4px;
                    margin: 10px 0;
                }
            </style>
        </head>
        <body>
            <div id="progressBanner" class="progress-banner">
                <p id="progressMessage">Loading...</p>
                <div class="progress-container">
                    <div class="progress-bar" id="progressBar" style="width: 0%"></div>
                </div>
            </div>
            <div id="content">
                <div class="welcome">
                    <h1>Welcome to Mail Insights!</h1>
                    <p>Configure your settings and launch an analysis to get started.</p>
                </div>
            </div>

            <script>
                const vscode = acquireVsCodeApi();

                window.addEventListener('message', event => {
                    const message = event.data;
                    switch (message.command) {
                        case 'showWelcome':
                            showWelcome();
                            break;
                        case 'showLoading':
                            showLoading(message.message);
                            break;
                        case 'updateProgress':
                            updateProgress(message.step, message.progress, message.message);
                            break;
                        case 'showEmails':
                            showEmails(message.emails, message.hasAnalysis);
                            break;
                        case 'showError':
                            showError(message.error);
                            break;
                    }
                });

                function showWelcome() {
                    document.getElementById('content').innerHTML = \`
                        <div class="welcome">
                            <h1>Mail Insights</h1>
                            <p class="welcome-subtitle">AI-powered email analysis using GitHub Copilot</p>
                            
                            <div class="welcome-section">
                                <h2>Getting Started</h2>
                                
                                <div class="guide-step" data-step="1">
                                    <div class="guide-step-title">Get an Outlook Access Token</div>
                                    <div class="guide-step-desc">
                                        Visit <a href="https://developer.microsoft.com/en-us/graph/graph-explorer" style="color: var(--vscode-textLink-foreground);">Microsoft Graph Explorer</a>, 
                                        sign in with your account, and copy the access token. Note that tokens expire after 1 hour.
                                    </div>
                                </div>
                                
                                <div class="guide-step" data-step="2">
                                    <div class="guide-step-title">Configure Your Settings</div>
                                    <div class="guide-step-desc">
                                        Click the gear icon above or the button below to open settings. Paste your access token and define what's important to you 
                                        (e.g., "Emails from my manager", "Customer issues", "Project deadlines").
                                    </div>
                                </div>
                                
                                <div class="guide-step" data-step="3">
                                    <div class="guide-step-title">Launch Your First Analysis</div>
                                    <div class="guide-step-desc">
                                        Click the rocket icon above or the button below. Select a time range (e.g., last 7 days), choose your Inbox folder, 
                                        and set the number of emails to analyze (start with 50-100 for your first run).
                                    </div>
                                </div>
                                
                                <div class="guide-step" data-step="4">
                                    <div class="guide-step-title">Review Your Results</div>
                                    <div class="guide-step-desc">
                                        Emails will be grouped by priority (Critical, High, Medium, Low, Minimal) based on your preferences. 
                                        Click any email to see full details, AI analysis, and action items. An insights summary will open automatically.
                                    </div>
                                </div>
                            </div>
                            
                            <div class="welcome-section">
                                <h2>Quick Actions</h2>
                                <div class="welcome-actions">
                                    <button class="action-button primary" onclick="openSettings()">Open Settings</button>
                                    <button class="action-button secondary" onclick="launchAnalysis()">Launch Analysis</button>
                                </div>
                            </div>
                        </div>
                    \`;
                }

                function openSettings() {
                    vscode.postMessage({ command: 'openSettings' });
                }

                function launchAnalysis() {
                    vscode.postMessage({ command: 'launchAnalysis' });
                }

                function showLoading(message) {
                    document.getElementById('content').innerHTML = \`
                        <div class="loading">
                            <p>\${message}</p>
                            <div class="progress-container">
                                <div class="progress-bar" style="width: 0%"></div>
                            </div>
                        </div>
                    \`;
                }

                function updateProgress(step, progress, message) {
                    const progressBanner = document.getElementById('progressBanner');
                    const progressBar = document.getElementById('progressBar');
                    const progressMessage = document.getElementById('progressMessage');
                    
                    if (progressBanner) {
                        progressBanner.classList.add('visible');
                    }
                    if (progressBar) {
                        progressBar.style.width = progress + '%';
                    }
                    if (progressMessage) {
                        progressMessage.textContent = step + ': ' + message;
                    }
                    
                    // Auto-hide after completion
                    if (progress >= 100) {
                        setTimeout(() => {
                            if (progressBanner) {
                                progressBanner.classList.remove('visible');
                            }
                        }, 2000);
                    }
                }

                function showEmails(emailsWithAnalysis, hasAnalysis) {
                    // Hide progress banner when showing emails
                    const progressBanner = document.getElementById('progressBanner');
                    if (progressBanner) {
                        progressBanner.classList.remove('visible');
                    }
                    
                    let html = '<div class="email-list">';
                    
                    // Add fold/unfold controls
                    html += '<div class="fold-controls">';
                    html += '<button class="fold-button" onclick="foldAll()">Fold All</button>';
                    html += '<button class="fold-button" onclick="unfoldAll()">Unfold All</button>';
                    html += '</div>';
                    
                    if (!hasAnalysis) {
                        // Before analysis: Group by subject, order by time desc
                        const groupedBySubject = {};
                        
                        emailsWithAnalysis.forEach(item => {
                            const subject = item.email.subject || 'No Subject';
                            if (!groupedBySubject[subject]) {
                                groupedBySubject[subject] = [];
                            }
                            groupedBySubject[subject].push(item);
                        });
                        
                        // Render groups sorted by most recent email in each group
                        const subjectGroups = Object.keys(groupedBySubject).sort((a, b) => {
                            const latestA = new Date(groupedBySubject[a][0].email.receivedDateTime).getTime();
                            const latestB = new Date(groupedBySubject[b][0].email.receivedDateTime).getTime();
                            return latestB - latestA;
                        });
                        
                        subjectGroups.forEach((subject, index) => {
                            const items = groupedBySubject[subject];
                            const groupId = 'group-' + index;
                            const timeRange = getTimeRange(items);
                            
                            html += '<div class="priority-group" data-group-id="' + groupId + '">';
                            html += '<div class="priority-header" onclick="toggleGroup(&quot;' + groupId + '&quot;)" title="' + escapeHtml(subject) + '" style="background-color: var(--vscode-editor-inactiveSelectionBackground);">';
                            html += '<span class="group-chevron">▼</span>';
                            html += '<span class="count-badge">' + items.length + '</span>';
                            html += '<span class="group-title">' + escapeHtml(subject) + '</span>';
                            html += '<span class="group-meta">' + timeRange + '</span>';
                            html += '</div>';
                            html += '<div class="group-content">';
                            items.forEach(item => {
                                html += renderEmail(item);
                            });
                            html += '</div>';
                            html += '</div>';
                        });
                    } else {
                        // After analysis: Group by priority first, then by subject, order by time desc
                        const priorityOrder = ['critical', 'high', 'medium', 'low', 'minimal'];
                        
                        priorityOrder.forEach(priority => {
                            const itemsWithPriority = emailsWithAnalysis.filter(item => 
                                (item.analysis?.priority || 'medium') === priority
                            );
                            
                            if (itemsWithPriority.length === 0) return;
                            
                            // Group by subject within priority
                            const groupedBySubject = {};
                            itemsWithPriority.forEach(item => {
                                const subject = item.email.subject || 'No Subject';
                                if (!groupedBySubject[subject]) {
                                    groupedBySubject[subject] = [];
                                }
                                groupedBySubject[subject].push(item);
                            });
                            
                            // Sort each subject group by time descending
                            Object.keys(groupedBySubject).forEach(subject => {
                                groupedBySubject[subject].sort((a, b) => 
                                    new Date(b.email.receivedDateTime).getTime() - new Date(a.email.receivedDateTime).getTime()
                                );
                            });
                            
                            // Sort subject groups by most recent email
                            const subjectGroups = Object.keys(groupedBySubject).sort((a, b) => {
                                const latestA = new Date(groupedBySubject[a][0].email.receivedDateTime).getTime();
                                const latestB = new Date(groupedBySubject[b][0].email.receivedDateTime).getTime();
                                return latestB - latestA;
                            });
                            
                            // Render priority section
                            const priorityGroupId = 'priority-' + priority;
                            const shouldCollapse = priority === 'low' || priority === 'minimal';
                            html += '<div class="priority-section" data-group-id="' + priorityGroupId + '">';
                            const priorityLabels = { 
                                critical: 'Critical Priority', 
                                high: 'High Priority', 
                                medium: 'Medium Priority', 
                                low: 'Low Priority',
                                minimal: 'Minimal Priority'
                            };
                            html += '<div class="priority-header priority-' + priority + '" onclick="toggleGroup(&quot;' + priorityGroupId + '&quot;)">';
                            html += '<span class="group-chevron' + (shouldCollapse ? ' collapsed' : '') + '">▼</span>';
                            html += '<span class="count-badge">' + itemsWithPriority.length + '</span>';
                            html += '<span class="group-title">' + priorityLabels[priority] + '</span>';
                            html += '</div>';
                            
                            // Wrap all subject groups in collapsible content
                            html += '<div class="group-content' + (shouldCollapse ? ' collapsed' : '') + '">';
                            
                            // Render subject groups within priority
                            subjectGroups.forEach((subject, index) => {
                                const items = groupedBySubject[subject];
                                const groupId = 'group-' + priority + '-' + index;
                                const timeRange = getTimeRange(items);
                                
                                html += '<div class="subject-group" data-group-id="' + groupId + '">';
                                html += '<div class="subject-header" onclick="toggleGroup(&quot;' + groupId + '&quot;)" title="' + escapeHtml(subject) + '">';
                                html += '<span class="group-chevron">▼</span>';
                                html += '<span class="count-badge">' + items.length + '</span>';
                                html += '<span class="group-title">' + escapeHtml(subject) + '</span>';
                                html += '<span class="subject-count">' + timeRange + '</span>';
                                html += '</div>';
                                html += '<div class="group-content">';
                                items.forEach(item => {
                                    html += renderEmail(item);
                                });
                                html += '</div>';
                                html += '</div>';
                            });
                            
                            html += '</div>'; // Close priority group-content
                            html += '</div>'; // Close priority-section
                        });
                    }

                    html += '</div>';
                    document.getElementById('content').innerHTML = html;

                    // Add click listeners for email items
                    document.querySelectorAll('.email-item').forEach(item => {
                        item.addEventListener('click', () => {
                            const emailId = item.getAttribute('data-email-id');
                            vscode.postMessage({ command: 'emailClicked', emailId });
                        });
                    });
                }
                
                function getTimeRange(items) {
                    if (items.length === 1) {
                        return formatShortDate(new Date(items[0].email.receivedDateTime));
                    }
                    const times = items.map(item => new Date(item.email.receivedDateTime).getTime());
                    const earliest = new Date(Math.min(...times));
                    const latest = new Date(Math.max(...times));
                    return formatShortDate(earliest) + ' - ' + formatShortDate(latest);
                }
                
                function formatShortDate(date) {
                    const now = new Date();
                    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
                    
                    if (diffDays === 0) {
                        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    } else if (diffDays < 7) {
                        return date.toLocaleDateString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' });
                    } else {
                        return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
                    }
                }
                
                function toggleGroup(groupId) {
                    const group = document.querySelector('[data-group-id="' + groupId + '"]');
                    if (!group) return;
                    
                    const content = group.querySelector('.group-content');
                    const chevron = group.querySelector('.group-chevron');
                    
                    if (content && chevron) {
                        content.classList.toggle('collapsed');
                        chevron.classList.toggle('collapsed');
                    }
                }
                
                function foldAll() {
                    document.querySelectorAll('.group-content').forEach(content => {
                        content.classList.add('collapsed');
                    });
                    document.querySelectorAll('.group-chevron').forEach(chevron => {
                        chevron.classList.add('collapsed');
                    });
                }
                
                function unfoldAll() {
                    document.querySelectorAll('.group-content').forEach(content => {
                        content.classList.remove('collapsed');
                    });
                    document.querySelectorAll('.group-chevron').forEach(chevron => {
                        chevron.classList.remove('collapsed');
                    });
                }

                function renderEmail(item) {
                    const email = item.email;
                    const analysis = item.analysis;
                    const date = new Date(email.receivedDateTime).toLocaleString();
                    const isUnread = email.isRead === false;
                    
                    let html = \`<div class="email-item" data-email-id="\${email.id}">\`;
                    html += \`<div class="read-indicator \${isUnread ? 'unread' : 'read'}"></div>\`;
                    html += \`<div class="email-content">\`;
                    html += \`<div class="email-subject \${isUnread ? 'unread' : ''}">\${escapeHtml(email.subject)}</div>\`;
                    html += \`<div class="email-from">From: \${escapeHtml(email.from.name)}</div>\`;
                    html += \`<div class="email-date">\${date}</div>\`;
                    if (analysis && analysis.category) {
                        html += \`<div class="email-category">\${escapeHtml(analysis.category)}</div>\`;
                    }
                    html += \`</div>\`;
                    html += \`</div>\`;
                    return html;
                }

                function showError(error) {
                    document.getElementById('content').innerHTML = \`
                        <div class="error">
                            <strong>Error:</strong> \${escapeHtml(error)}
                        </div>
                    \`;
                }

                function escapeHtml(text) {
                    const div = document.createElement('div');
                    div.textContent = text;
                    return div.innerHTML;
                }
            </script>
        </body>
        </html>`;
    }
}
