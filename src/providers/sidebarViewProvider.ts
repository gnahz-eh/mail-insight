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

        content += `---\n\n`;
        content += `## Email Content\n\n`;
        
        // Strip HTML if present
        const bodyText = this.stripHtml(email.body || email.bodyPreview);
        content += bodyText;

        // Show in a new editor
        const doc = await vscode.workspace.openTextDocument({
            content: content,
            language: 'markdown'
        });

        await vscode.window.showTextDocument(doc, {
            preview: true,
            viewColumn: vscode.ViewColumn.One
        });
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

    private _getHtmlForWebview(webview: vscode.Webview) {
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Mail Insights</title>
            <style>
                body {
                    padding: 10px;
                    color: var(--vscode-foreground);
                    font-family: var(--vscode-font-family);
                    font-size: var(--vscode-font-size);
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
                    const content = document.getElementById('content');
                    if (!content.querySelector('.loading')) {
                        showLoading(message);
                    }
                    const progressBar = content.querySelector('.progress-bar');
                    const loadingText = content.querySelector('.loading p');
                    if (progressBar) {
                        progressBar.style.width = progress + '%';
                    }
                    if (loadingText) {
                        loadingText.textContent = message;
                    }
                }

                function showEmails(emailsWithAnalysis) {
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
