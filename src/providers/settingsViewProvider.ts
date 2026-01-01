import * as vscode from 'vscode';
import { SettingsManager } from '../services/settingsManager';
import { OutlookService } from '../services/outlookService';
import { Client } from '@microsoft/microsoft-graph-client';
import { MailInsightsSettings, PriorityHint } from '../types';

export class SettingsViewProvider {
    private panel: vscode.WebviewPanel | undefined;
    private settingsManager: SettingsManager;
    private context: vscode.ExtensionContext;
    private outlookService: OutlookService;

    constructor(
        private readonly extensionUri: vscode.Uri,
        settingsManager: SettingsManager,
        context: vscode.ExtensionContext,
        outlookService: OutlookService
    ) {
        this.settingsManager = settingsManager;
        this.context = context;
        this.outlookService = outlookService;
    }

    public show() {
        if (this.panel) {
            this.panel.reveal(vscode.ViewColumn.One);
            return;
        }

        this.panel = vscode.window.createWebviewPanel(
            'mailInsightsSettings',
            'Mail Insights Settings',
            vscode.ViewColumn.One,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        this.panel.webview.html = this.getHtmlForWebview(this.panel.webview);

        // Handle messages from the webview
        this.panel.webview.onDidReceiveMessage(
            async (message: any) => {
                switch (message.command) {
                    case 'getSettings':
                        await this.sendSettings();
                        break;
                    case 'saveSettings':
                        await this.saveSettings(message.settings);
                        break;
                    case 'testConnection':
                        await this.testConnection(message.accessToken);
                        break;
                }
            },
            undefined
        );

        this.panel.onDidDispose(() => {
            this.panel = undefined;
        });

        // Send initial settings
        this.sendSettings();
    }

    private async sendSettings() {
        if (this.panel) {
            const settings = this.settingsManager.getSettings();
            this.panel.webview.postMessage({
                command: 'loadSettings',
                settings: {
                    ...settings,
                    accessToken: settings.accessToken ? '***' : '' // Mask token for display
                }
            });
        }
    }

    private async saveSettings(settings: MailInsightsSettings) {
        try {
            // If token is masked, keep the existing token
            if (settings.accessToken === '***') {
                const currentSettings = this.settingsManager.getSettings();
                settings.accessToken = currentSettings.accessToken;
            }

            await this.settingsManager.saveSettings(settings);
            
            // Mark settings as configured in globalState
            await this.context.globalState.update('settingsConfigured', true);
            
            if (this.panel) {
                this.panel.webview.postMessage({
                    command: 'saveSuccess'
                });
            }
            
            // Show confirmation message to user
            await vscode.window.showInformationMessage('Settings saved successfully! You can now launch an analysis.');
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to save settings: ${error}`);
        }
    }

    private async testConnection(accessToken: string) {
        try {
            if (!accessToken || accessToken.trim() === '' || accessToken === '***') {
                throw new Error('Access token is required for testing connection.');
            }

            // Test the connection by making a direct API call
            const response = await fetch('https://graph.microsoft.com/v1.0/me', {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP ${response.status}: ${errorText}`);
            }

            const userData = await response.json() as any;
            const displayName = userData.displayName || 'Unknown User';
            const mail = userData.mail || userData.userPrincipalName || 'Unknown';
            
            if (this.panel) {
                this.panel.webview.postMessage({
                    command: 'testResult',
                    success: true,
                    message: `Connected successfully! User: ${displayName} (${mail})`
                });
            }
            
            vscode.window.showInformationMessage(
                `Connection successful! User: ${displayName} (${mail})`
            );
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            
            if (this.panel) {
                this.panel.webview.postMessage({
                    command: 'testResult',
                    success: false,
                    message: errorMessage
                });
            }
            
            vscode.window.showErrorMessage(`Connection test failed: ${errorMessage}`);
        }
    }

    private getHtmlForWebview(webview: vscode.Webview): string {
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Mail Insights Settings</title>
            <style>
                body {
                    padding: 20px;
                    color: var(--vscode-foreground);
                    font-family: var(--vscode-font-family);
                    font-size: var(--vscode-font-size);
                    max-width: 800px;
                    margin: 0 auto;
                }
                h1 {
                    border-bottom: 1px solid var(--vscode-panel-border);
                    padding-bottom: 10px;
                }
                h2 {
                    margin-top: 30px;
                    color: var(--vscode-foreground);
                }
                .form-group {
                    margin-bottom: 20px;
                }
                label {
                    display: block;
                    margin-bottom: 5px;
                    font-weight: bold;
                }
                input[type="text"],
                input[type="password"],
                textarea {
                    width: 100%;
                    padding: 8px;
                    background: var(--vscode-input-background);
                    color: var(--vscode-input-foreground);
                    border: 1px solid var(--vscode-input-border);
                    border-radius: 4px;
                    box-sizing: border-box;
                }
                textarea {
                    min-height: 100px;
                    resize: vertical;
                }
                button {
                    padding: 8px 16px;
                    background: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                    margin-right: 10px;
                }
                button:hover {
                    background: var(--vscode-button-hoverBackground);
                }
                button.secondary {
                    background: var(--vscode-button-secondaryBackground);
                    color: var(--vscode-button-secondaryForeground);
                }
                button.secondary:hover {
                    background: var(--vscode-button-secondaryHoverBackground);
                }
                .hint-list {
                    margin-top: 10px;
                }
                .hint-item {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-bottom: 10px;
                    padding: 10px;
                    background: var(--vscode-editor-background);
                    border: 1px solid var(--vscode-panel-border);
                    border-radius: 4px;
                }
                .hint-item input {
                    flex: 1;
                }
                .hint-item select {
                    background: var(--vscode-input-background);
                    color: var(--vscode-input-foreground);
                    border: 1px solid var(--vscode-input-border);
                    padding: 5px;
                    border-radius: 4px;
                }
                .hint-item button {
                    padding: 5px 10px;
                    margin: 0;
                }
                .add-hint-btn {
                    margin-top: 10px;
                }
                .description {
                    font-size: 0.9em;
                    color: var(--vscode-descriptionForeground);
                    margin-top: 5px;
                }
                .actions {
                    margin-top: 30px;
                    padding-top: 20px;
                    border-top: 1px solid var(--vscode-panel-border);
                }
            </style>
        </head>
        <body>
            <h1>Mail Insights Settings</h1>

            <div class="form-group">
                <label for="accessToken">Outlook Access Token</label>
                <input type="password" id="accessToken" placeholder="Enter your Outlook access token">
                <div class="description">
                    You need a valid access token to access your Outlook emails. 
                    <a href="https://developer.microsoft.com/en-us/graph/graph-explorer">Get a token from Graph Explorer</a>
                </div>
            </div>

            <h2>What is Important to You</h2>
            
            <div class="form-group">
                <label for="importantFreeText">Free Text Description</label>
                <textarea id="importantFreeText" placeholder="Describe what topics, senders, or types of emails are important to you..."></textarea>
                <div class="description">
                    This text will be used as context when analyzing your emails.
                </div>
            </div>

            <div class="form-group">
                <label>Important Topics (List Style)</label>
                <div id="importantHints" class="hint-list"></div>
                <button class="add-hint-btn secondary" onclick="addImportantHint()">+ Add Topic</button>
                <div class="description">
                    Add specific topics that are important to you. Priority: 1 (low) to 5 (high).
                </div>
            </div>

            <h2>What is NOT Important to You</h2>

            <div class="form-group">
                <label>Less Important Topics (List Style)</label>
                <div id="notImportantHints" class="hint-list"></div>
                <button class="add-hint-btn secondary" onclick="addNotImportantHint()">+ Add Topic</button>
                <div class="description">
                    Add topics that are less important. Priority: 1 (more important) to 5 (less important).
                </div>
            </div>

            <div class="actions">
                <button onclick="saveSettings()">Save Settings</button>
                <button class="secondary" onclick="testConnection()">Test Connection</button>
            </div>

            <script>
                const vscode = acquireVsCodeApi();
                let currentSettings = null;

                window.addEventListener('message', event => {
                    const message = event.data;
                    switch (message.command) {
                        case 'loadSettings':
                            loadSettings(message.settings);
                            break;
                        case 'saveSuccess':
                            // Settings saved successfully
                            break;
                        case 'testResult':
                            if (message.success) {
                                alert('Connection test successful!');
                            } else {
                                alert('Connection test failed: ' + message.message);
                            }
                            break;
                    }
                });

                function loadSettings(settings) {
                    currentSettings = settings;
                    document.getElementById('accessToken').value = settings.accessToken || '';
                    document.getElementById('importantFreeText').value = settings.importantFreeText || '';
                    
                    renderImportantHints(settings.importantHints || []);
                    renderNotImportantHints(settings.notImportantHints || []);
                }

                function renderImportantHints(hints) {
                    const container = document.getElementById('importantHints');
                    container.innerHTML = '';
                    hints.forEach((hint, index) => {
                        const div = document.createElement('div');
                        div.className = 'hint-item';
                        div.innerHTML = \`
                            <input type="text" value="\${escapeHtml(hint.name)}" data-index="\${index}" data-type="important">
                            <select data-index="\${index}" data-type="important">
                                <option value="1" \${hint.priority === 1 ? 'selected' : ''}>1</option>
                                <option value="2" \${hint.priority === 2 ? 'selected' : ''}>2</option>
                                <option value="3" \${hint.priority === 3 ? 'selected' : ''}>3</option>
                                <option value="4" \${hint.priority === 4 ? 'selected' : ''}>4</option>
                                <option value="5" \${hint.priority === 5 ? 'selected' : ''}>5</option>
                            </select>
                            <button onclick="removeImportantHint(\${index})">Remove</button>
                        \`;
                        container.appendChild(div);
                    });
                }

                function renderNotImportantHints(hints) {
                    const container = document.getElementById('notImportantHints');
                    container.innerHTML = '';
                    hints.forEach((hint, index) => {
                        const div = document.createElement('div');
                        div.className = 'hint-item';
                        div.innerHTML = \`
                            <input type="text" value="\${escapeHtml(hint.name)}" data-index="\${index}" data-type="notimportant">
                            <select data-index="\${index}" data-type="notimportant">
                                <option value="1" \${hint.priority === 1 ? 'selected' : ''}>1</option>
                                <option value="2" \${hint.priority === 2 ? 'selected' : ''}>2</option>
                                <option value="3" \${hint.priority === 3 ? 'selected' : ''}>3</option>
                                <option value="4" \${hint.priority === 4 ? 'selected' : ''}>4</option>
                                <option value="5" \${hint.priority === 5 ? 'selected' : ''}>5</option>
                            </select>
                            <button onclick="removeNotImportantHint(\${index})">Remove</button>
                        \`;
                        container.appendChild(div);
                    });
                }

                function addImportantHint() {
                    if (!currentSettings.importantHints) {
                        currentSettings.importantHints = [];
                    }
                    currentSettings.importantHints.push({
                        id: Date.now().toString(),
                        name: 'New Topic',
                        priority: 3
                    });
                    renderImportantHints(currentSettings.importantHints);
                }

                function removeImportantHint(index) {
                    currentSettings.importantHints.splice(index, 1);
                    renderImportantHints(currentSettings.importantHints);
                }

                function addNotImportantHint() {
                    if (!currentSettings.notImportantHints) {
                        currentSettings.notImportantHints = [];
                    }
                    currentSettings.notImportantHints.push({
                        id: Date.now().toString(),
                        name: 'New Topic',
                        priority: 3
                    });
                    renderNotImportantHints(currentSettings.notImportantHints);
                }

                function removeNotImportantHint(index) {
                    currentSettings.notImportantHints.splice(index, 1);
                    renderNotImportantHints(currentSettings.notImportantHints);
                }

                function saveSettings() {
                    // Collect current values
                    const settings = {
                        accessToken: document.getElementById('accessToken').value,
                        importantFreeText: document.getElementById('importantFreeText').value,
                        importantHints: [],
                        notImportantHints: []
                    };

                    // Collect important hints
                    document.querySelectorAll('#importantHints .hint-item').forEach((item) => {
                        const input = item.querySelector('input');
                        const select = item.querySelector('select');
                        const id = currentSettings.importantHints[input.dataset.index]?.id || Date.now().toString();
                        settings.importantHints.push({
                            id: id,
                            name: input.value,
                            priority: parseInt(select.value)
                        });
                    });

                    // Collect not important hints
                    document.querySelectorAll('#notImportantHints .hint-item').forEach((item) => {
                        const input = item.querySelector('input');
                        const select = item.querySelector('select');
                        const id = currentSettings.notImportantHints[input.dataset.index]?.id || Date.now().toString();
                        settings.notImportantHints.push({
                            id: id,
                            name: input.value,
                            priority: parseInt(select.value)
                        });
                    });

                    currentSettings = settings;
                    vscode.postMessage({ command: 'saveSettings', settings });
                }

                function testConnection() {
                    const accessToken = document.getElementById('accessToken').value;
                    vscode.postMessage({ command: 'testConnection', accessToken });
                }

                function escapeHtml(text) {
                    const div = document.createElement('div');
                    div.textContent = text;
                    return div.innerHTML;
                }

                // Request initial settings
                vscode.postMessage({ command: 'getSettings' });
            </script>
        </body>
        </html>`;
    }
}
