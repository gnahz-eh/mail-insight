import * as vscode from 'vscode';
import { LaunchOptions, TimeRangeOption, MailFolder } from '../types';

export class LaunchOptionsViewProvider {
    private panel: vscode.WebviewPanel | undefined;
    private onLaunchCallback?: (options: LaunchOptions) => Promise<void>;
    private mailFolders: MailFolder[] = [];

    constructor(
        private readonly extensionUri: vscode.Uri
    ) {}

    public setOnLaunchCallback(callback: (options: LaunchOptions) => Promise<void>) {
        this.onLaunchCallback = callback;
    }

    public setMailFolders(folders: MailFolder[]) {
        this.mailFolders = folders;
        if (this.panel) {
            this.panel.webview.postMessage({
                command: 'loadFolders',
                folders: folders
            });
        }
    }

    public show() {
        if (this.panel) {
            this.panel.reveal(vscode.ViewColumn.One);
            return;
        }

        this.panel = vscode.window.createWebviewPanel(
            'mailInsightsLaunch',
            'Launch Email Analysis',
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
                    case 'launch':
                        await this.handleLaunch(message.options);
                        break;
                    case 'requestFolders':
                        this.sendFolders();
                        break;
                }
            },
            undefined
        );

        this.panel.onDidDispose(() => {
            this.panel = undefined;
        });

        // Send folders if available
        if (this.mailFolders.length > 0) {
            this.sendFolders();
        }
    }

    private sendFolders() {
        if (this.panel) {
            this.panel.webview.postMessage({
                command: 'loadFolders',
                folders: this.mailFolders
            });
        }
    }

    private async handleLaunch(options: LaunchOptions) {
        if (this.onLaunchCallback) {
            try {
                await this.onLaunchCallback(options);
                if (this.panel) {
                    this.panel.dispose();
                }
            } catch (error) {
                vscode.window.showErrorMessage(`Failed to launch analysis: ${error}`);
            }
        }
    }

    private getHtmlForWebview(webview: vscode.Webview): string {
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Launch Email Analysis</title>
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
                .form-group {
                    margin-bottom: 20px;
                }
                label {
                    display: block;
                    margin-bottom: 5px;
                    font-weight: bold;
                }
                select,
                input[type="number"],
                input[type="date"] {
                    width: 100%;
                    padding: 8px;
                    background: var(--vscode-input-background);
                    color: var(--vscode-input-foreground);
                    border: 1px solid var(--vscode-input-border);
                    border-radius: 4px;
                    box-sizing: border-box;
                }
                .custom-date-range {
                    display: none;
                    margin-top: 10px;
                    padding: 10px;
                    background: var(--vscode-editor-background);
                    border: 1px solid var(--vscode-panel-border);
                    border-radius: 4px;
                }
                .custom-date-range.visible {
                    display: block;
                }
                .date-inputs {
                    display: flex;
                    gap: 10px;
                    margin-top: 10px;
                }
                .date-inputs > div {
                    flex: 1;
                }
                .custom-count {
                    display: none;
                    margin-top: 10px;
                }
                .custom-count.visible {
                    display: block;
                }
                button {
                    padding: 10px 20px;
                    background: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 14px;
                    margin-right: 10px;
                }
                button:hover {
                    background: var(--vscode-button-hoverBackground);
                }
                button:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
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
                .loading {
                    display: none;
                    text-align: center;
                    padding: 20px;
                }
                .loading.visible {
                    display: block;
                }
            </style>
        </head>
        <body>
            <div id="form-container">
                <h1>Launch Email Analysis</h1>

                <div class="form-group">
                    <label for="timeRange">Time Range</label>
                    <select id="timeRange" onchange="handleTimeRangeChange()">
                        <option value="last7days">Last 7 Days</option>
                        <option value="last30days" selected>Last 30 Days</option>
                        <option value="last90days">Last 90 Days</option>
                        <option value="custom">Custom Range</option>
                    </select>
                    <div class="description">
                        Select the time period for emails to analyze.
                    </div>
                </div>

                <div id="customDateRange" class="custom-date-range">
                    <label>Custom Date Range</label>
                    <div class="date-inputs">
                        <div>
                            <label for="startDate">Start Date</label>
                            <input type="date" id="startDate">
                        </div>
                        <div>
                            <label for="endDate">End Date</label>
                            <input type="date" id="endDate">
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <label for="folder">Mail Folder</label>
                    <select id="folder">
                        <option value="">Loading folders...</option>
                    </select>
                    <div class="description">
                        Select which mail folder to analyze.
                    </div>
                </div>

                <div class="form-group">
                    <label for="maxEmailCount">Maximum Number of Emails</label>
                    <select id="maxEmailCount" onchange="handleEmailCountChange()">
                        <option value="50">50</option>
                        <option value="100" selected>100</option>
                        <option value="200">200</option>
                        <option value="500">500</option>
                        <option value="custom">Custom</option>
                    </select>
                    <div id="customCountInput" class="custom-count">
                        <label for="customCount">Enter Custom Count</label>
                        <input type="number" id="customCount" min="1" max="10000" placeholder="Enter number (1-10000)">
                    </div>
                    <div class="description">
                        Maximum number of emails to retrieve and analyze.
                    </div>
                </div>

                <div class="actions">
                    <button id="launchBtn" onclick="launch()">🚀 Launch Analysis</button>
                </div>
            </div>

            <div id="loading" class="loading">
                <p>Loading mail folders...</p>
            </div>

            <script>
                const vscode = acquireVsCodeApi();
                let mailFolders = [];

                window.addEventListener('message', event => {
                    const message = event.data;
                    switch (message.command) {
                        case 'loadFolders':
                            loadFolders(message.folders);
                            break;
                    }
                });

                function loadFolders(folders) {
                    mailFolders = folders;
                    const select = document.getElementById('folder');
                    select.innerHTML = '';
                    
                    if (folders.length === 0) {
                        select.innerHTML = '<option value="">No folders available</option>';
                        document.getElementById('launchBtn').disabled = true;
                        return;
                    }

                    folders.forEach(folder => {
                        const option = document.createElement('option');
                        option.value = folder.id;
                        option.textContent = folder.displayName;
                        
                        // Select Inbox by default
                        if (folder.displayName.toLowerCase() === 'inbox') {
                            option.selected = true;
                        }
                        
                        select.appendChild(option);
                    });

                    document.getElementById('launchBtn').disabled = false;
                    document.getElementById('loading').classList.remove('visible');
                }

                function handleEmailCountChange() {
                    const maxEmailCount = document.getElementById('maxEmailCount').value;
                    const customCountInput = document.getElementById('customCountInput');
                    
                    if (maxEmailCount === 'custom') {
                        customCountInput.classList.add('visible');
                        // Focus on the input
                        setTimeout(() => document.getElementById('customCount').focus(), 100);
                    } else {
                        customCountInput.classList.remove('visible');
                    }
                }

                function handleTimeRangeChange() {
                    const timeRange = document.getElementById('timeRange').value;
                    const customDateRange = document.getElementById('customDateRange');
                    
                    if (timeRange === 'custom') {
                        customDateRange.classList.add('visible');
                        
                        // Set default dates if not set
                        const today = new Date();
                        const thirtyDaysAgo = new Date(today);
                        thirtyDaysAgo.setDate(today.getDate() - 30);
                        
                        if (!document.getElementById('startDate').value) {
                            document.getElementById('startDate').value = thirtyDaysAgo.toISOString().split('T')[0];
                        }
                        if (!document.getElementById('endDate').value) {
                            document.getElementById('endDate').value = today.toISOString().split('T')[0];
                        }
                    } else {
                        customDateRange.classList.remove('visible');
                    }
                }

                function launch() {
                    const timeRange = document.getElementById('timeRange').value;
                    const folderId = document.getElementById('folder').value;
                    const maxEmailCountSelect = document.getElementById('maxEmailCount').value;
                    
                    let maxEmailCount;
                    if (maxEmailCountSelect === 'custom') {
                        maxEmailCount = parseInt(document.getElementById('customCount').value);
                        if (!maxEmailCount || maxEmailCount < 1 || maxEmailCount > 10000) {
                            alert('Please enter a valid custom email count (1-10000)');
                            return;
                        }
                    } else {
                        maxEmailCount = parseInt(maxEmailCountSelect);
                    }

                    if (!folderId) {
                        alert('Please select a mail folder');
                        return;
                    }

                    const folderName = mailFolders.find(f => f.id === folderId)?.displayName || 'Unknown';

                    const options = {
                        timeRange: timeRange,
                        folderId: folderId,
                        folderName: folderName,
                        maxEmailCount: maxEmailCount
                    };

                    // Add custom dates if applicable
                    if (timeRange === 'custom') {
                        const startDate = document.getElementById('startDate').value;
                        const endDate = document.getElementById('endDate').value;
                        
                        if (!startDate || !endDate) {
                            alert('Please select both start and end dates');
                            return;
                        }
                        
                        options.customStartDate = startDate;
                        options.customEndDate = endDate;
                    }

                    vscode.postMessage({ command: 'launch', options });
                }

                // Initialize
                handleTimeRangeChange();
                handleEmailCountChange();
                document.getElementById('loading').classList.add('visible');
                vscode.postMessage({ command: 'requestFolders' });
            </script>
        </body>
        </html>`;
    }
}
