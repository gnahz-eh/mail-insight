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
                emails: emailsWithAnalysis 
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
                .welcome {
                    text-align: center;
                    padding: 40px 20px;
                }
                .welcome h1 {
                    color: var(--vscode-foreground);
                    margin-bottom: 20px;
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
                    margin-bottom: 20px;
                }
                .priority-header {
                    font-weight: bold;
                    padding: 8px;
                    margin-bottom: 5px;
                    border-radius: 4px;
                }
                .priority-high {
                    background-color: rgba(255, 0, 0, 0.2);
                    border-left: 4px solid #ff0000;
                }
                .priority-medium {
                    background-color: rgba(255, 165, 0, 0.2);
                    border-left: 4px solid #ffa500;
                }
                .priority-low {
                    background-color: rgba(0, 128, 0, 0.2);
                    border-left: 4px solid #008000;
                }
                .email-item {
                    padding: 10px;
                    margin: 5px 0;
                    border: 1px solid var(--vscode-panel-border);
                    border-radius: 4px;
                    cursor: pointer;
                    transition: background-color 0.2s;
                }
                .email-item:hover {
                    background-color: var(--vscode-list-hoverBackground);
                }
                .email-subject {
                    font-weight: bold;
                    margin-bottom: 5px;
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
                            showEmails(message.emails);
                            break;
                        case 'showError':
                            showError(message.error);
                            break;
                    }
                });

                function showWelcome() {
                    document.getElementById('content').innerHTML = \`
                        <div class="welcome">
                            <h1>Welcome to Mail Insights!</h1>
                            <p>Configure your settings using the gear icon above, then click the rocket to launch an analysis.</p>
                        </div>
                    \`;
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

                function showEmails(emailsWithAnalysis) {
                    // Hide progress banner when showing emails
                    const progressBanner = document.getElementById('progressBanner');
                    if (progressBanner) {
                        progressBanner.classList.remove('visible');
                    }
                    
                    const grouped = {
                        high: [],
                        medium: [],
                        low: []
                    };

                    emailsWithAnalysis.forEach(item => {
                        const priority = item.analysis?.priority || 'low';
                        grouped[priority].push(item);
                    });

                    let html = '<div class="email-list">';

                    if (grouped.high.length > 0) {
                        html += '<div class="priority-group">';
                        html += '<div class="priority-header priority-high">High Priority (' + grouped.high.length + ')</div>';
                        grouped.high.forEach(item => {
                            html += renderEmail(item);
                        });
                        html += '</div>';
                    }

                    if (grouped.medium.length > 0) {
                        html += '<div class="priority-group">';
                        html += '<div class="priority-header priority-medium">Medium Priority (' + grouped.medium.length + ')</div>';
                        grouped.medium.forEach(item => {
                            html += renderEmail(item);
                        });
                        html += '</div>';
                    }

                    if (grouped.low.length > 0) {
                        html += '<div class="priority-group">';
                        html += '<div class="priority-header priority-low">Low Priority (' + grouped.low.length + ')</div>';
                        grouped.low.forEach(item => {
                            html += renderEmail(item);
                        });
                        html += '</div>';
                    }

                    html += '</div>';
                    document.getElementById('content').innerHTML = html;

                    // Add click listeners
                    document.querySelectorAll('.email-item').forEach(item => {
                        item.addEventListener('click', () => {
                            const emailId = item.getAttribute('data-email-id');
                            vscode.postMessage({ command: 'emailClicked', emailId });
                        });
                    });
                }

                function renderEmail(item) {
                    const email = item.email;
                    const analysis = item.analysis;
                    const date = new Date(email.receivedDateTime).toLocaleString();
                    
                    let html = \`<div class="email-item" data-email-id="\${email.id}">\`;
                    html += \`<div class="email-subject">\${escapeHtml(email.subject)}</div>\`;
                    html += \`<div class="email-from">From: \${escapeHtml(email.from.name)}</div>\`;
                    html += \`<div class="email-date">\${date}</div>\`;
                    if (analysis && analysis.category) {
                        html += \`<div class="email-category">\${escapeHtml(analysis.category)}</div>\`;
                    }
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
