import * as vscode from 'vscode';
import { Email, EmailAnalysisResult } from '../types';
import { HistoryManager } from '../services/historyManager';
import { SettingsManager } from '../services/settingsManager';
import { DashboardViewProvider } from './DashboardViewProvider';

export class SidebarViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'mailInsights.sidebarView';
    private _view?: vscode.WebviewView;
    private _emails: Email[] = [];
    private _analyses: Map<string, EmailAnalysisResult> = new Map();
    private _subjectGroups: { groupId: string; groupTitle: string; subjects: string[] }[] = [];
    private _context: vscode.ExtensionContext;
    private _settingsConfigured: boolean = false;
    private _currentView: 'welcome' | 'settings' | 'launchOptions' | 'emails' | 'history' = 'welcome';
    private _mailFolders: any[] = [];
    private _dashboardProvider?: DashboardViewProvider;
    private _orchestrator?: any; // Reference to orchestrator to check running status

    constructor(
        private readonly _extensionUri: vscode.Uri,
        context: vscode.ExtensionContext,
        dashboardProvider?: DashboardViewProvider
    ) {
        this._context = context;
        this._dashboardProvider = dashboardProvider;
    }

    public setOrchestrator(orchestrator: any) {
        this._orchestrator = orchestrator;
    }

    public clearCurrentEmailListState() {
        // Clear the currentEmailList state to indicate analysis is no longer ongoing
        this._context.globalState.update('currentEmailList', undefined);
    }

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
                    this.showSettings();
                    break;
                case 'launchAnalysis':
                    await vscode.commands.executeCommand('mailInsights.launchAnalysis');
                    break;
                case 'checkSettings':
                    // Check if settings have been configured at least once
                    this._settingsConfigured = this._context.globalState.get<boolean>('settingsConfigured', false);
                    webviewView.webview.postMessage({ 
                        command: 'settingsStatus', 
                        hasSettings: this._settingsConfigured 
                    });
                    break;
                case 'saveSettings':
                    await this.saveSettings(data.settings);
                    break;
                case 'getSettings':
                    await this.sendSettings();
                    break;
                case 'launchWithOptions':
                    await vscode.commands.executeCommand('mailInsights.executeLaunch', data.options);
                    break;
                case 'testConnection':
                    await this.testConnection(data.accessToken);
                    break;
                case 'showHistory':
                    await this.showHistory();
                    break;
                case 'loadHistory':
                    await this.loadHistory(data.historyId);
                    break;
                case 'deleteHistory':
                    await this.deleteHistory(data.historyId);
                    break;
                case 'deleteAllHistory':
                    await this.deleteAllHistory();
                    break;
                case 'browseHistoryPath':
                    await this.browseHistoryPath();
                    break;
            }
        });

        // Handle visibility changes - restore state when view becomes visible
        webviewView.onDidChangeVisibility(() => {
            if (webviewView.visible) {
                this.restoreState();
            }
        });

        // Initial load - restore state
        this.restoreState();
    }

    private async restoreState() {
        // Get the last active view when user left
        const lastView = this._context.globalState.get<'welcome' | 'settings' | 'launchOptions' | 'emails' | 'history'>('lastActiveView', 'welcome');
        
        if (lastView === 'emails') {
            // If user was viewing emails, always use showLastInsight logic to show the most appropriate view
            await this.showLastInsight();
            return;
        } else if (lastView === 'settings') {
            // User was viewing settings when they left
            this.showSettings();
            return;
        } else if (lastView === 'launchOptions') {
            // User was viewing launch options when they left
            this.showLaunchOptions();
            return;
        } else if (lastView === 'history') {
            // User was viewing history when they left
            await this.showHistory();
            return;
        }
        
        // Default: show welcome guide
        this.showWelcome();
    }

    public showWelcome() {
        this._currentView = 'welcome';
        this._context.globalState.update('lastActiveView', 'welcome');
        if (this._view) {
            this._view.webview.postMessage({ command: 'showWelcome' });
        }
    }

    public showSettings() {
        this._currentView = 'settings';
        this._context.globalState.update('lastActiveView', 'settings');
        if (this._view) {
            this._view.webview.postMessage({ command: 'showSettings' });
        }
    }

    public async clearAllState() {
        // Clear all stored state
        await this._context.globalState.update('hasLaunchedInsight', undefined);
        await this._context.globalState.update('lastInsight', undefined);
        await this._context.globalState.update('currentEmailList', undefined);
        await this._context.globalState.update('settingsConfigured', undefined);
        await this._context.globalState.update('lastActiveView', undefined);
        
        // Clear all settings including Important Topics
        const settingsManager = SettingsManager.getInstance();
        await settingsManager.clearSettings();
        
        // Reset internal state
        this._emails = [];
        this._analyses.clear();
        this._subjectGroups = [];
        this._settingsConfigured = false;
        this._currentView = 'welcome';
        
        // Show welcome page
        this.showWelcome();
        
        // Show confirmation
        vscode.window.showInformationMessage('All state cleared! Extension reset to initial state.');
    }

    public setMailFolders(folders: any[]) {
        this._mailFolders = folders;
    }

    public setSubjectGroups(groups: { groupId: string; groupTitle: string; subjects: string[] }[]) {
        this._subjectGroups = groups;
    }

    public showLaunchOptions() {
        this._currentView = 'launchOptions';
        this._context.globalState.update('lastActiveView', 'launchOptions');
        if (this._view) {
            this._view.webview.postMessage({ 
                command: 'showLaunchOptions',
                folders: this._mailFolders
            });
        }
    }

    public async showLastInsight() {
        // Priority 1: Check if there's an ongoing analysis
        // We need to check with the orchestrator if analysis is currently running
        // For now, we'll check if we have current state without checking orchestrator
        
        const currentEmailList = this._context.globalState.get<{ emails: Email[] }>('currentEmailList');
        const lastInsight = this._context.globalState.get<{ emails: Email[], analyses: EmailAnalysisResult[], subjectGroups?: any[] }>('lastInsight');
        
        // Detect if there's ongoing analysis by checking timestamps and state
        const isOngoingAnalysis = this.detectOngoingAnalysis(currentEmailList, lastInsight);
        
        if (isOngoingAnalysis) {
            // Show ongoing analysis based on current phase
            if (lastInsight && lastInsight.emails && lastInsight.analyses && lastInsight.analyses.length > 0) {
                // Phase 2: Analysis completed, show grouped mail list
                this._emails = lastInsight.emails;
                this._analyses.clear();
                lastInsight.analyses.forEach(analysis => {
                    this._analyses.set(analysis.emailId, analysis);
                });
                
                if (lastInsight.subjectGroups) {
                    this._subjectGroups = lastInsight.subjectGroups;
                }
                
                this.showEmails(this._emails, lastInsight.analyses, true);
                return;
            } else if (currentEmailList && currentEmailList.emails && currentEmailList.emails.length > 0) {
                // Phase 1: Emails retrieved but no analysis yet, show simple mail list
                this._emails = currentEmailList.emails;
                this.showEmails(this._emails, undefined, true);
                return;
            }
        }
        
        // Priority 2: No ongoing analysis - show latest history (completed analysis)
        const settingsManager = SettingsManager.getInstance();
        const historyStoragePath = settingsManager.getHistoryStoragePath();
        
        if (historyStoragePath) {
            const historyManager = HistoryManager.getInstance(this._context);
            const historyList = await historyManager.loadHistoryList(historyStoragePath);
            
            if (historyList && historyList.length > 0) {
                // Load the most recent history
                const latestHistory = historyList[0];
                const historyData = await historyManager.loadHistoryData(historyStoragePath, latestHistory.id);
                
                if (historyData) {
                    // Show historical insight in sidebar
                    const analysisResults = historyData.analysisResponse.emailAnalyses;
                    this.showEmails(historyData.emails, analysisResults, true);
                    
                    // Show dashboard with proper LLM insights
                    if (this._dashboardProvider) {
                        const insights = this.createInsightsFromHistory(historyData.insightsSummary, historyData.emails);
                        this._dashboardProvider.show(insights, historyData.emails);
                    }
                    
                    vscode.window.showInformationMessage(`Showing latest insight: ${historyData.metadata.displayName}`);
                    return;
                }
            }
        }
        
        // Fallback: No insight available
        vscode.window.showInformationMessage('You haven\'t launched any insight yet. Click the rocket icon to start your first analysis.');
    }

    /**
     * Detect if there's ongoing analysis by checking orchestrator status and state consistency
     */
    private detectOngoingAnalysis(
        currentEmailList: { emails: Email[] } | undefined, 
        lastInsight: { emails: Email[], analyses: EmailAnalysisResult[], subjectGroups?: any[] } | undefined
    ): boolean {
        // First check: Is orchestrator currently running analysis?
        if (this._orchestrator && this._orchestrator.isAnalysisRunning()) {
            return true;
        }
        
        // Second check: Do we have current email list indicating recent analysis?
        if (currentEmailList && currentEmailList.emails && currentEmailList.emails.length > 0) {
            // If no analysis results exist yet, definitely ongoing (Phase 1)
            if (!lastInsight || !lastInsight.analyses || lastInsight.analyses.length === 0) {
                return true;
            }
            
            // If analysis exists but for different emails, current list is newer (ongoing)
            if (lastInsight.emails.length !== currentEmailList.emails.length ||
                (currentEmailList.emails[0]?.id !== lastInsight.emails[0]?.id)) {
                return true;
            }
        }
        
        return false; // No ongoing analysis detected
    }

    private async sendSettings() {
        if (this._view) {
            const settingsManager = (await import('../services/settingsManager')).SettingsManager.getInstance(this._context);
            const settings = settingsManager.getSettings();
            this._view.webview.postMessage({
                command: 'loadSettings',
                settings: {
                    ...settings,
                    accessToken: settings.accessToken ? '***' : '' // Mask token for display
                }
            });
        }
    }

    private async testConnection(accessToken: string) {
        try {
            if (!accessToken) {
                vscode.window.showErrorMessage('Please provide an access token to test.');
                return;
            }

            // Create a temporary settings manager with the provided token
            const settingsManager = (await import('../services/settingsManager')).SettingsManager.getInstance(this._context);
            const currentSettings = settingsManager.getSettings();
            
            // Create a temporary settings object with the test token
            const tempSettings = { ...currentSettings, accessToken };
            
            // Create a temporary settings manager that returns our test settings
            const tempSettingsManager = {
                getSettings: () => tempSettings,
                saveSettings: async () => {}
            };
            
            const { OutlookService } = await import('../services/outlookService');
            const outlookService = new OutlookService(tempSettingsManager as any);
            
            const isConnected = await outlookService.testConnection();
            
            if (isConnected) {
                vscode.window.showInformationMessage('✓ Connection successful! Your Outlook access token is valid.');
            } else {
                vscode.window.showErrorMessage('✗ Connection failed. Please check your access token and try again.');
            }
        } catch (error) {
            vscode.window.showErrorMessage(`Connection test failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    private async saveSettings(settings: any) {
        try {
            const settingsManager = (await import('../services/settingsManager')).SettingsManager.getInstance(this._context);
            
            // If token is masked, keep the existing token
            if (settings.accessToken === '***') {
                const currentSettings = settingsManager.getSettings();
                settings.accessToken = currentSettings.accessToken;
            }

            await settingsManager.saveSettings(settings);
            
            // Mark settings as configured in globalState
            await this._context.globalState.update('settingsConfigured', true);
            this._settingsConfigured = true;
            
            // Notify extension to reinitialize services with new settings
            await vscode.commands.executeCommand('mailInsights.reloadServices');
            
            if (this._view) {
                this._view.webview.postMessage({
                    command: 'settingsSaved'
                });
            }
            
            // Show confirmation and return to welcome page
            vscode.window.showInformationMessage('Settings saved successfully! You can now launch an analysis.');
            this.showWelcome();
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to save settings: ${error}`);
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

    public showEmails(emails: Email[], analyses?: EmailAnalysisResult[], isRestoration: boolean = false) {
        this._emails = emails;
        this._currentView = 'emails';
        this._context.globalState.update('lastActiveView', 'emails');
        
        const hasAnalysis = !!analyses && analyses.length > 0;
        
        if (analyses) {
            this._analyses.clear();
            analyses.forEach(analysis => {
                this._analyses.set(analysis.emailId, analysis);
            });
            
            // Mark that user has launched at least one insight and save to globalState
            this._context.globalState.update('hasLaunchedInsight', true);
            
            // Store last insight in globalState for persistence across sessions
            this._context.globalState.update('lastInsight', {
                emails: this._emails,
                analyses: analyses,
                subjectGroups: this._subjectGroups
            });
        } else {
            // Save current email list even without analysis (step #2 state)
            this._context.globalState.update('currentEmailList', {
                emails: this._emails
            });
        }

        if (this._view) {
            const emailsWithAnalysis = emails.map(email => ({
                email,
                analysis: this._analyses.get(email.id)
            }));

            console.log('Sending showEmails message:', {
                emailCount: emailsWithAnalysis.length,
                hasAnalysis,
                subjectGroupsCount: this._subjectGroups.length
            });

            this._view.webview.postMessage({ 
                command: 'showEmails', 
                emails: emailsWithAnalysis,
                hasAnalysis, // Pass flag to indicate whether to group by priority
                subjectGroups: this._subjectGroups, // Pass LLM-generated subject groups
                isRestoration // Pass flag to indicate if this is a restoration from saved state
            });
        }
    }

    public showError(error: string) {
        if (this._view) {
            this._view.webview.postMessage({ command: 'showError', error });
        }
    }

    public filterByActionPlan(category: string, emailIds: string[]) {
        if (this._view) {
            this._view.webview.postMessage({ 
                command: 'filterEmails', 
                filterType: 'actionPlan',
                category: category,
                emailIds: emailIds 
            });
        }
    }

    public filterByCategory(category: string, emailIds: string[]) {
        if (this._view) {
            this._view.webview.postMessage({ 
                command: 'filterEmails', 
                filterType: 'category',
                category: category,
                emailIds: emailIds 
            });
        }
    }

    public clearFilter() {
        if (this._view) {
            this._view.webview.postMessage({ 
                command: 'clearFilter'
            });
        }
    }

    public async showHistory() {
        this._currentView = 'history';
        this._context.globalState.update('lastActiveView', 'history');
        
        if (this._view) {
            // Load history list from HistoryManager
            const settingsManager = SettingsManager.getInstance();
            const historyStoragePath = settingsManager.getHistoryStoragePath();
            
            if (!historyStoragePath || historyStoragePath.trim() === '') {
                this._view.webview.postMessage({ 
                    command: 'showHistoryView',
                    historyList: [],
                    error: 'History storage path not configured. Please configure it in settings.'
                });
                return;
            }
            
            const historyManager = HistoryManager.getInstance(this._context);
            const historyList = await historyManager.loadHistoryList(historyStoragePath);
            
            this._view.webview.postMessage({ 
                command: 'showHistoryView',
                historyList: historyList,
                error: null
            });
        }
    }

    private async loadHistory(historyId: string) {
        const settingsManager = SettingsManager.getInstance();
        const historyStoragePath = settingsManager.getHistoryStoragePath();
        
        if (!historyStoragePath) {
            vscode.window.showErrorMessage('History storage path not configured.');
            return;
        }
        
        const historyManager = HistoryManager.getInstance(this._context);
        const historyData = await historyManager.loadHistoryData(historyStoragePath, historyId);
        
        if (!historyData) {
            vscode.window.showErrorMessage('Failed to load insight history.');
            return;
        }
        
        // Restore sidebar email list view with analysis results
        const analysisResults = historyData.analysisResponse.emailAnalyses;
        this.showEmails(historyData.emails, analysisResults, true);
        
        // Restore dashboard with insights
        if (this._dashboardProvider) {
            // Convert parsed insights to EmailInsights format
            const insights = this.createInsightsFromHistory(historyData.insightsSummary, historyData.emails);
            this._dashboardProvider.show(insights, historyData.emails);
        }
        
        vscode.window.showInformationMessage(`Loaded insight history: ${historyData.metadata.displayName}`);
    }

    private async deleteHistory(historyId: string) {
        const settingsManager = SettingsManager.getInstance();
        const historyStoragePath = settingsManager.getHistoryStoragePath();
        
        if (!historyStoragePath) {
            vscode.window.showErrorMessage('History storage path not configured.');
            return;
        }
        
        const confirm = await vscode.window.showWarningMessage(
            'Are you sure you want to delete this insight history?',
            { modal: true },
            'Delete'
        );
        
        if (confirm === 'Delete') {
            const historyManager = HistoryManager.getInstance(this._context);
            const success = await historyManager.deleteHistory(historyStoragePath, historyId);
            
            if (success) {
                // Refresh history list
                await this.showHistory();
                vscode.window.showInformationMessage('Insight history deleted successfully.');
            }
        }
    }

    private async deleteAllHistory() {
        const settingsManager = SettingsManager.getInstance();
        const historyStoragePath = settingsManager.getHistoryStoragePath();
        
        if (!historyStoragePath) {
            vscode.window.showErrorMessage('History storage path not configured.');
            return;
        }
        
        const confirm = await vscode.window.showWarningMessage(
            'Are you sure you want to delete ALL insight history? This action cannot be undone.',
            { modal: true },
            'Delete All'
        );
        
        if (confirm === 'Delete All') {
            const historyManager = HistoryManager.getInstance(this._context);
            const success = await historyManager.deleteAllHistory(historyStoragePath);
            
            if (success) {
                // Refresh history list
                await this.showHistory();
                vscode.window.showInformationMessage('All insight history deleted successfully.');
            }
        }
    }

    private async browseHistoryPath() {
        const options: vscode.OpenDialogOptions = {
            canSelectFiles: false,
            canSelectFolders: true,
            canSelectMany: false,
            openLabel: 'Select Folder',
            title: 'Select History Storage Folder'
        };

        const folderUri = await vscode.window.showOpenDialog(options);
        
        if (folderUri && folderUri.length > 0) {
            const selectedPath = folderUri[0].fsPath;
            
            // Send the selected path back to the webview
            if (this._view) {
                this._view.webview.postMessage({ 
                    command: 'historyPathSelected',
                    path: selectedPath
                });
            }
        }
    }

    private createInsightsFromHistory(parsedInsights: any, emails: Email[]): any {
        // This is a simplified conversion - adjust based on your actual EmailInsights structure
        return {
            totalEmails: emails.length,
            highPriority: parsedInsights.highPriority || 0,
            mediumPriority: parsedInsights.mediumPriority || 0,
            lowPriority: parsedInsights.lowPriority || 0,
            criticalCount: parsedInsights.criticalCount || 0,
            minimalCount: parsedInsights.minimalCount || 0,
            categories: new Map(),
            actionItems: parsedInsights.actionItems || [],
            insights: parsedInsights.insights || '',
            timestamp: new Date().toISOString(),
            ...parsedInsights // Include all other fields from parsed insights
        };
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
            if (analysis.categories && analysis.categories.length > 0) {
                content += `**Categories:** ${analysis.categories.join(', ')}\n\n`;
            }
            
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
                    color: #ff0000;
                    font-weight: bold;
                }
                .priority-high {
                    color: #ff6600;
                    font-weight: bold;
                }
                .priority-medium {
                    color: #ffd700;
                    font-weight: bold;
                }
                .priority-low {
                    color: #7cb342;
                    font-weight: bold;
                }
                .priority-minimal {
                    color: #64b5f6;
                    font-weight: bold;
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
                ${analysis.categories && analysis.categories.length > 0 ? `<div class="metadata-row"><strong>Categories:</strong> ${analysis.categories.map(cat => this.escapeHtml(cat)).join(', ')}</div>` : ''}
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
                .email-list-transition-out {
                    animation: fadeOutList 0.4s ease-out forwards;
                }
                .email-list-transition-in {
                    animation: fadeInList 0.5s ease-in forwards;
                }
                @keyframes fadeOutList {
                    0% {
                        opacity: 1;
                        transform: translateY(0);
                    }
                    100% {
                        opacity: 0;
                        transform: translateY(-20px);
                    }
                }
                @keyframes fadeInList {
                    0% {
                        opacity: 0;
                        transform: translateY(20px);
                    }
                    100% {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                .priority-section {
                    margin-bottom: 10px;
                }
                .priority-section.animated {
                    opacity: 0;
                    animation: fadeInPriority 0.4s ease-out forwards;
                }
                .priority-section.animated:nth-child(1) { animation-delay: 0.1s; }
                .priority-section.animated:nth-child(2) { animation-delay: 0.2s; }
                .priority-section.animated:nth-child(3) { animation-delay: 0.3s; }
                .priority-section.animated:nth-child(4) { animation-delay: 0.4s; }
                .priority-section.animated:nth-child(5) { animation-delay: 0.5s; }
                @keyframes fadeInPriority {
                    0% {
                        opacity: 0;
                        transform: translateX(-30px);
                    }
                    100% {
                        opacity: 1;
                        transform: translateX(0);
                    }
                }
                .priority-group {
                    margin-bottom: 8px;
                    border-left: 3px solid var(--vscode-panel-border);
                    padding-left: 8px;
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
                    border-left: 5px solid #ff0000;
                    box-shadow: 0 0 8px rgba(255, 0, 0, 0.6);
                }
                .priority-high {
                    background-color: transparent;
                    border-left: 5px solid #ff6600;
                    box-shadow: 0 0 8px rgba(255, 102, 0, 0.5);
                }
                .priority-medium {
                    background-color: transparent;
                    border-left: 5px solid #ffd700;
                    box-shadow: 0 0 8px rgba(255, 215, 0, 0.5);
                }
                .priority-low {
                    background-color: transparent;
                    border-left: 5px solid #7cb342;
                    box-shadow: 0 0 6px rgba(124, 179, 66, 0.4);
                }
                .priority-minimal {
                    background-color: transparent;
                    border-left: 5px solid #64b5f6;
                    box-shadow: 0 0 5px rgba(100, 181, 246, 0.3);
                }
                .subject-group {
                    margin-bottom: 6px;
                    margin-left: 10px;
                    border-left: 3px solid var(--vscode-panel-border);
                    padding-left: 8px;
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
                .standalone-email {
                    margin: 8px 0;
                    border-left: 3px solid var(--vscode-panel-border);
                    padding-left: 8px;
                }
                .priority-section .standalone-email {
                    margin-left: 10px;
                }
                .standalone-email .email-item {
                    margin: 0;
                }
                .standalone-subject {
                    font-size: 0.85em;
                    color: var(--vscode-descriptionForeground);
                    margin-bottom: 4px;
                    font-weight: 500;
                    padding-left: 4px;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .standalone-subject-title {
                    flex: 1;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    min-width: 0;
                }
                .standalone-subject-date {
                    color: var(--vscode-descriptionForeground);
                    font-weight: normal;
                    font-size: 1em;
                    font-family: monospace;
                    white-space: nowrap;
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
                .email-categories {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 4px;
                    margin-top: 5px;
                }
                .email-category {
                    display: inline-block;
                    padding: 2px 8px;
                    border-radius: 3px;
                    font-size: 0.8em;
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
                .delete-btn {
                    transition: all 0.2s ease;
                }
                .delete-btn:hover {
                    background-color: var(--vscode-inputValidation-errorBackground) !important;
                    color: var(--vscode-errorForeground) !important;
                    transform: scale(1.05);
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
                            <button id="launchBtn" class="action-button secondary" onclick="launchAnalysis()" disabled>Launch Analysis</button>
                        </div>
                    </div>
                </div>
            </div>

            <script>
                const vscode = acquireVsCodeApi();

                let currentSettings = null;
                let mailFolders = [];
                let hasShownAnalyzedList = false;  // Track if analyzed list has been displayed
                let hasShownAnyEmailList = false;  // Track if any email list has been displayed
                let isRestoringFromState = false;  // Track if we're restoring from saved state
                
                // Filter state
                let currentFilterEmailIds = null;  // Array of email IDs to show when filtered
                let currentFilterType = null;  // 'actionPlan' or 'category'
                let currentFilterCategory = null;  // Name of the filter category
                let allEmailsCache = null;  // Cache of all emails for restoring after filter clear
                let allEmailsHasAnalysis = false;  // Cache the hasAnalysis state
                let allEmailsSubjectGroups = [];  // Cache the subjectGroups

                window.addEventListener('message', event => {
                    const message = event.data;
                    switch (message.command) {
                        case 'showWelcome':
                            showWelcome();
                            break;
                        case 'showSettings':
                            showSettings();
                            break;
                        case 'showLaunchOptions':
                            mailFolders = message.folders || [];
                            showLaunchOptions();
                            break;
                        case 'showLoading':
                            showLoading(message.message);
                            break;
                        case 'updateProgress':
                            updateProgress(message.step, message.progress, message.message);
                            break;
                        case 'showEmails':
                            if (message.isRestoration) {
                                isRestoringFromState = true;
                            }
                            showEmails(message.emails, message.hasAnalysis, message.subjectGroups || []);
                            break;
                        case 'showError':
                            showError(message.error);
                            break;
                        case 'settingsStatus':
                            updateLaunchButtonState(message.hasSettings);
                            break;
                        case 'loadSettings':
                            loadSettingsData(message.settings);
                            break;
                        case 'settingsSaved':
                            // Settings saved, will auto-navigate to welcome
                            break;
                        case 'filterEmails':
                            filterEmailList(message.filterType, message.category, message.emailIds);
                            break;
                        case 'clearFilter':
                            clearEmailFilter();
                            break;
                        case 'showHistoryView':
                            showHistoryList(message.historyList, message.error);
                            break;
                        case 'historyPathSelected':
                            const historyPathInput = document.getElementById('historyStoragePath');
                            if (historyPathInput) {
                                historyPathInput.value = message.path;
                            }
                            break;
                    }
                });
                
                // Check settings status on load
                vscode.postMessage({ command: 'checkSettings' });

                function showWelcome() {
                    isRestoringFromState = false;
                    document.getElementById('content').innerHTML = \`
                        <div class="welcome">
                            <h1>Mail Insights</h1>
                            <p class="welcome-subtitle">AI-powered email analysis using GitHub Copilot</p>
                            
                            <div class="welcome-section">
                                <h2>Getting Started</h2>
                                
                                <div class="guide-step" data-step="1">
                                    <div class="guide-step-title">Configure Your Settings</div>
                                    <div class="guide-step-desc">
                                        Click <strong>Settings</strong> and add your Outlook access token from <a href="https://developer.microsoft.com/en-us/graph/graph-explorer" style="color: var(--vscode-textLink-foreground);">Graph Explorer</a>. 
                                        Define important topics (e.g., "Manager emails", "Customer issues").
                                    </div>
                                </div>
                                
                                <div class="guide-step" data-step="2">
                                    <div class="guide-step-title">Launch Analysis</div>
                                    <div class="guide-step-desc">
                                        Click <strong>Launch Analysis</strong>, select time range and folders, then set email count (start with 50-100).
                                    </div>
                                </div>
                                
                                <div class="guide-step" data-step="3">
                                    <div class="guide-step-title">Review Results</div>
                                    <div class="guide-step-desc">
                                        Emails appear during analysis, then get grouped by AI priority and subject. A dashboard opens automatically.
                                    </div>
                                </div>
                                
                                <div class="guide-step" data-step="4">
                                    <div class="guide-step-title">Access Insights</div>
                                    <div class="guide-step-desc">
                                        Use <strong>Show Last Insight</strong> for recent results or <strong>History</strong> for past analyses. 
                                        Click emails for detailed AI analysis and action items.
                                    </div>
                                </div>
                                
                                <div class="guide-step" data-step="5">
                                    <div class="guide-step-title">Additional Options</div>
                                    <div class="guide-step-desc">
                                        <strong>Home</strong> returns here. <strong>Clear State</strong> resets everything if needed.
                                    </div>
                                </div>
                            </div>
                            
                            <div class="welcome-section">
                                <h2>Quick Actions</h2>
                                <div class="welcome-actions">
                                    <button class="action-button primary" onclick="openSettings()">Open Settings</button>
                                    <button id="launchBtn" class="action-button secondary" onclick="launchAnalysis()" disabled>Launch Analysis</button>
                                </div>
                            </div>
                        </div>
                    \`;
                    
                    // Request settings check
                    vscode.postMessage({ command: 'checkSettings' });
                }
                
                function updateLaunchButtonState(hasSettings) {
                    const launchBtn = document.getElementById('launchBtn');
                    if (launchBtn) {
                        launchBtn.disabled = !hasSettings;
                        if (!hasSettings) {
                            launchBtn.title = 'Configure settings first';
                            launchBtn.style.opacity = '0.5';
                            launchBtn.style.cursor = 'not-allowed';
                        } else {
                            launchBtn.title = '';
                            launchBtn.style.opacity = '1';
                            launchBtn.style.cursor = 'pointer';
                        }
                    }
                }

                function openSettings() {
                    vscode.postMessage({ command: 'openSettings' });
                }

                function showSettings() {
                    document.getElementById('content').innerHTML = \`
                        <div class="settings-form" style="padding: 20px;">
                            <h1 style="font-size: 18px; margin-bottom: 20px;">Configure Settings</h1>

                            <div class="form-group" style="margin-bottom: 20px;">
                                <label for="accessToken" style="display: block; margin-bottom: 5px; font-weight: bold;">Outlook Access Token</label>
                                <input type="password" id="accessToken" placeholder="Enter your Outlook access token" style="width: 100%; padding: 8px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px; box-sizing: border-box;">
                                <div style="font-size: 0.9em; color: var(--vscode-descriptionForeground); margin-top: 5px;">
                                    Get your token from <a href="https://developer.microsoft.com/en-us/graph/graph-explorer" style="color: var(--vscode-textLink-foreground);">Graph Explorer</a>
                                </div>
                            </div>

                            <div class="form-group" style="margin-bottom: 20px;">
                                <label for="historyStoragePath" style="display: block; margin-bottom: 5px; font-weight: bold;">History Storage Path (Optional)</label>
                                <div style="display: flex; gap: 8px; align-items: center;">
                                    <input type="text" id="historyStoragePath" placeholder="e.g., C:\\Users\\YourName\\Documents\\MailInsights" style="flex: 1; padding: 8px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px; box-sizing: border-box;">
                                    <button class="action-button secondary" onclick="browseHistoryPath()" style="padding: 8px 16px; font-size: 13px; border: none; border-radius: 4px; cursor: pointer; background-color: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); white-space: nowrap;">Browse...</button>
                                </div>
                                <div style="font-size: 0.9em; color: var(--vscode-descriptionForeground); margin-top: 5px;">
                                    Local folder path to save insight history. Leave empty to disable history saving.
                                </div>
                            </div>

                            <h2 style="font-size: 16px; margin: 30px 0 15px 0;">What is Important to You</h2>
                            
                            <div class="form-group" style="margin-bottom: 20px;">
                                <label for="importantFreeText" style="display: block; margin-bottom: 5px; font-weight: bold;">Free Text Description</label>
                                <textarea id="importantFreeText" placeholder="Describe what topics, senders, or types of emails are important to you..." style="width: 100%; min-height: 80px; padding: 8px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px; box-sizing: border-box; resize: vertical;"></textarea>
                            </div>

                            <div class="form-group" style="margin-bottom: 20px;">
                                <label style="display: block; margin-bottom: 8px; font-weight: bold;">Important Topics (List Style)</label>
                                <div id="importantHints" style="margin-bottom: 10px;"></div>
                                <button class="action-button secondary" onclick="addImportantHint()" style="padding: 6px 12px; font-size: 13px; border: none; border-radius: 2px; cursor: pointer; background-color: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground);">+ Add Topic</button>
                            </div>

                            <h2 style="font-size: 16px; margin: 30px 0 15px 0;">What is NOT Important to You</h2>

                            <div class="form-group" style="margin-bottom: 20px;">
                                <label style="display: block; margin-bottom: 8px; font-weight: bold;">Less Important Topics</label>
                                <div id="notImportantHints" style="margin-bottom: 10px;"></div>
                                <button class="action-button secondary" onclick="addNotImportantHint()" style="padding: 6px 12px; font-size: 13px; border: none; border-radius: 2px; cursor: pointer; background-color: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground);">+ Add Topic</button>
                            </div>

                            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid var(--vscode-panel-border); display: flex; gap: 10px;">
                                <button class="action-button primary" onclick="saveSettingsFromForm()" style="padding: 8px 16px; font-size: 13px; border: none; border-radius: 2px; cursor: pointer; background-color: var(--vscode-button-background); color: var(--vscode-button-foreground);">Save Settings</button>
                                <button class="action-button primary" onclick="testConnectionFromForm()" style="padding: 8px 16px; font-size: 13px; border: none; border-radius: 2px; cursor: pointer; background-color: var(--vscode-button-background); color: var(--vscode-button-foreground);">Test Connection</button>
                                <button class="action-button secondary" onclick="showWelcome()" style="padding: 8px 16px; font-size: 13px; border: none; border-radius: 2px; cursor: pointer; background-color: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground);">Cancel</button>
                            </div>
                        </div>
                    \`;
                    
                    // Request current settings
                    vscode.postMessage({ command: 'getSettings' });
                }

                function loadSettingsData(settings) {
                    currentSettings = settings;
                    const accessTokenInput = document.getElementById('accessToken');
                    const importantFreeTextArea = document.getElementById('importantFreeText');
                    const historyStoragePathInput = document.getElementById('historyStoragePath');
                    
                    if (accessTokenInput) {
                        accessTokenInput.value = settings.accessToken || '';
                    }
                    if (importantFreeTextArea) {
                        importantFreeTextArea.value = settings.importantFreeText || '';
                    }
                    if (historyStoragePathInput) {
                        historyStoragePathInput.value = settings.historyStoragePath || '';
                    }
                    
                    renderImportantHints(settings.importantHints || []);
                    renderNotImportantHints(settings.notImportantHints || []);
                }

                function renderImportantHints(hints) {
                    const container = document.getElementById('importantHints');
                    if (!container) return;
                    container.innerHTML = '';
                    hints.forEach((hint, index) => {
                        const div = document.createElement('div');
                        div.style.cssText = 'display: flex; gap: 10px; margin-bottom: 10px; padding: 10px; background: var(--vscode-editor-background); border: 1px solid var(--vscode-panel-border); border-radius: 4px; align-items: center;';
                        div.innerHTML = \`
                            <input type="text" value="\${escapeHtml(hint.name)}" data-index="\${index}" data-type="important" style="flex: 1; padding: 5px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px;">
                            <select data-index="\${index}" data-type="important" style="padding: 5px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px;">
                                <option value="1" \${hint.priority === 1 ? 'selected' : ''}>1</option>
                                <option value="2" \${hint.priority === 2 ? 'selected' : ''}>2</option>
                                <option value="3" \${hint.priority === 3 ? 'selected' : ''}>3</option>
                                <option value="4" \${hint.priority === 4 ? 'selected' : ''}>4</option>
                                <option value="5" \${hint.priority === 5 ? 'selected' : ''}>5</option>
                            </select>
                            <button onclick="removeImportantHint(\${index})" style="padding: 5px 10px; background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); border: none; border-radius: 4px; cursor: pointer;">Remove</button>
                        \`;
                        container.appendChild(div);
                    });
                }

                function renderNotImportantHints(hints) {
                    const container = document.getElementById('notImportantHints');
                    if (!container) return;
                    container.innerHTML = '';
                    hints.forEach((hint, index) => {
                        const div = document.createElement('div');
                        div.style.cssText = 'display: flex; gap: 10px; margin-bottom: 10px; padding: 10px; background: var(--vscode-editor-background); border: 1px solid var(--vscode-panel-border); border-radius: 4px; align-items: center;';
                        div.innerHTML = \`
                            <input type="text" value="\${escapeHtml(hint.name)}" data-index="\${index}" data-type="notimportant" style="flex: 1; padding: 5px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px;">
                            <select data-index="\${index}" data-type="notimportant" style="padding: 5px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px;">
                                <option value="1" \${hint.priority === 1 ? 'selected' : ''}>1</option>
                                <option value="2" \${hint.priority === 2 ? 'selected' : ''}>2</option>
                                <option value="3" \${hint.priority === 3 ? 'selected' : ''}>3</option>
                                <option value="4" \${hint.priority === 4 ? 'selected' : ''}>4</option>
                                <option value="5" \${hint.priority === 5 ? 'selected' : ''}>5</option>
                            </select>
                            <button onclick="removeNotImportantHint(\${index})" style="padding: 5px 10px; background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); border: none; border-radius: 4px; cursor: pointer;">Remove</button>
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

                function saveSettingsFromForm() {
                    // Collect current values
                    const settings = {
                        accessToken: document.getElementById('accessToken').value,
                        importantFreeText: document.getElementById('importantFreeText').value,
                        historyStoragePath: document.getElementById('historyStoragePath').value,
                        importantHints: [],
                        notImportantHints: []
                    };

                    // Collect important hints
                    document.querySelectorAll('#importantHints > div').forEach((item) => {
                        const input = item.querySelector('input');
                        const select = item.querySelector('select');
                        const index = parseInt(input.dataset.index);
                        const id = currentSettings.importantHints[index]?.id || Date.now().toString();
                        settings.importantHints.push({
                            id: id,
                            name: input.value,
                            priority: parseInt(select.value)
                        });
                    });

                    // Collect not important hints
                    document.querySelectorAll('#notImportantHints > div').forEach((item) => {
                        const input = item.querySelector('input');
                        const select = item.querySelector('select');
                        const index = parseInt(input.dataset.index);
                        const id = currentSettings.notImportantHints[index]?.id || Date.now().toString();
                        settings.notImportantHints.push({
                            id: id,
                            name: input.value,
                            priority: parseInt(select.value)
                        });
                    });

                    currentSettings = settings;
                    vscode.postMessage({ command: 'saveSettings', settings });
                }

                function testConnectionFromForm() {
                    const accessToken = document.getElementById('accessToken').value;
                    if (!accessToken || accessToken === '***') {
                        alert('Please enter a valid access token to test the connection.');
                        return;
                    }
                    vscode.postMessage({ command: 'testConnection', accessToken });
                }

                function browseHistoryPath() {
                    vscode.postMessage({ command: 'browseHistoryPath' });
                }

                function showLaunchOptions() {
                    document.getElementById('content').innerHTML = \`
                        <div class="launch-options" style="padding: 20px;">
                            <h1 style="font-size: 18px; margin-bottom: 20px;">Launch Email Analysis</h1>

                            <div class="form-group" style="margin-bottom: 20px;">
                                <label for="timeRange" style="display: block; margin-bottom: 8px; font-weight: bold;">Time Range</label>
                                <select id="timeRange" onchange="handleTimeRangeChange()" style="width: 100%; padding: 8px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px; box-sizing: border-box;">
                                    <option value="last1day" selected>Last 1 Day</option>
                                    <option value="last7days">Last 7 Days</option>
                                    <option value="last30days">Last 30 Days</option>
                                    <option value="last90days">Last 90 Days</option>
                                    <option value="custom">Custom Range</option>
                                </select>
                                <div style="font-size: 0.9em; color: var(--vscode-descriptionForeground); margin-top: 5px;">
                                    Select the time period for emails to analyze
                                </div>
                            </div>

                            <div id="customDateRange" style="display: none; margin-bottom: 20px; padding: 10px; background: var(--vscode-editor-background); border: 1px solid var(--vscode-panel-border); border-radius: 4px;">
                                <label style="display: block; margin-bottom: 8px; font-weight: bold;">Custom Date Range</label>
                                <div style="display: flex; gap: 10px;">
                                    <div style="flex: 1;">
                                        <label for="startDate" style="display: block; margin-bottom: 5px; font-size: 0.9em;">Start Date</label>
                                        <input type="date" id="startDate" style="width: 100%; padding: 8px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px; box-sizing: border-box;">
                                    </div>
                                    <div style="flex: 1;">
                                        <label for="endDate" style="display: block; margin-bottom: 5px; font-size: 0.9em;">End Date</label>
                                        <input type="date" id="endDate" style="width: 100%; padding: 8px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px; box-sizing: border-box;">
                                    </div>
                                </div>
                            </div>

                            <div class="form-group" style="margin-bottom: 20px;">
                                <label style="display: block; margin-bottom: 8px; font-weight: bold;">Mail Folders (Select Multiple)</label>
                                <div id="folderList" style="max-height: 200px; overflow-y: auto; border: 1px solid var(--vscode-input-border); border-radius: 4px; padding: 8px; background: var(--vscode-input-background);">
                                    <!-- Folders will be populated here -->
                                </div>
                                <div id="selectedFoldersSummary" style="margin-top: 8px; padding: 8px; background: var(--vscode-editor-inactiveSelectionBackground); border-radius: 4px; font-size: 0.9em;">
                                    <!-- Selected folders will be shown here -->
                                </div>
                                <div style="font-size: 0.9em; color: var(--vscode-descriptionForeground); margin-top: 5px;">
                                    Select one or more folders to analyze (emails from all selected folders will be merged)
                                </div>
                            </div>

                            <div class="form-group" style="margin-bottom: 20px;">
                                <label for="readFilter" style="display: block; margin-bottom: 8px; font-weight: bold;">Email Read Status Filter</label>
                                <select id="readFilter" style="width: 100%; padding: 8px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px; box-sizing: border-box;">
                                    <option value="both" selected>Both Read and Unread</option>
                                    <option value="unread">Only Unread</option>
                                    <option value="read">Only Read</option>
                                </select>
                                <div style="font-size: 0.9em; color: var(--vscode-descriptionForeground); margin-top: 5px;">
                                    Filter emails by their read status
                                </div>
                            </div>

                            <div class="form-group" style="margin-bottom: 20px;">
                                <label for="maxEmailCount" style="display: block; margin-bottom: 8px; font-weight: bold;">Maximum Number of Emails</label>
                                <select id="maxEmailCount" onchange="handleEmailCountChange()" style="width: 100%; padding: 8px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px; box-sizing: border-box;">
                                    <option value="10" selected>10</option>
                                    <option value="50">50</option>
                                    <option value="100">100</option>
                                    <option value="200">200</option>
                                    <option value="500">500</option>
                                    <option value="custom">Custom</option>
                                </select>
                                <div id="customCountInput" style="display: none; margin-top: 10px;">
                                    <label for="customCount" style="display: block; margin-bottom: 5px; font-size: 0.9em;">Enter Custom Count</label>
                                    <input type="number" id="customCount" min="1" max="10000" placeholder="Enter number (1-10000)" style="width: 100%; padding: 8px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px; box-sizing: border-box;">
                                </div>
                                <div style="font-size: 0.9em; color: var(--vscode-descriptionForeground); margin-top: 5px;">
                                    Maximum number of emails to retrieve and analyze
                                </div>
                            </div>

                            <div class="form-group" style="margin-bottom: 20px;">
                                <label style="display: block; margin-bottom: 12px; font-weight: bold;">Analysis Pipeline Steps</label>
                                <div style="font-size: 0.9em; color: var(--vscode-descriptionForeground); margin-bottom: 10px;">
                                    Select which stages to execute (each stage depends on the previous ones)
                                </div>
                                <div id="pipelineSteps" style="display: flex; flex-direction: column; gap: 8px;">
                                    <div class="pipeline-step" onclick="selectStep(3)" style="display: flex; align-items: center; padding: 10px 12px; background: var(--vscode-editor-background); border: 2px solid var(--vscode-panel-border); border-radius: 4px; cursor: pointer; transition: all 0.2s;">
                                        <div id="indicator3" style="width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--vscode-panel-border); margin-right: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                                            <div style="width: 10px; height: 10px; border-radius: 50%; background: var(--vscode-focusBorder); display: none;" class="dot"></div>
                                        </div>
                                        <input type="radio" name="pipelineStep" value="3" id="step3" style="display: none;">
                                        <div style="flex: 1;">
                                            <label for="step3" style="cursor: pointer; font-size: 0.95em; font-weight: 600; display: block; margin-bottom: 2px;">📧 Retrieve Emails</label>
                                            <div style="font-size: 0.85em; color: var(--vscode-descriptionForeground);">Fetch user profile, validate folders, and retrieve emails</div>
                                        </div>
                                    </div>
                                    <div class="pipeline-step" onclick="selectStep(5)" style="display: flex; align-items: center; padding: 10px 12px; background: var(--vscode-editor-background); border: 2px solid var(--vscode-panel-border); border-radius: 4px; cursor: pointer; transition: all 0.2s;">
                                        <div id="indicator5" style="width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--vscode-panel-border); margin-right: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                                            <div style="width: 10px; height: 10px; border-radius: 50%; background: var(--vscode-focusBorder); display: none;" class="dot"></div>
                                        </div>
                                        <input type="radio" name="pipelineStep" value="5" id="step5" style="display: none;">
                                        <div style="flex: 1;">
                                            <label for="step5" style="cursor: pointer; font-size: 0.95em; font-weight: 600; display: block; margin-bottom: 2px;">🤖 Analyze with AI</label>
                                            <div style="font-size: 0.85em; color: var(--vscode-descriptionForeground);">Prepare prompt and analyze emails using AI</div>
                                        </div>
                                    </div>
                                    <div class="pipeline-step" onclick="selectStep(8)" style="display: flex; align-items: center; padding: 10px 12px; background: var(--vscode-editor-background); border: 2px solid var(--vscode-panel-border); border-radius: 4px; cursor: pointer; transition: all 0.2s;">
                                        <div id="indicator8" style="width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--vscode-panel-border); margin-right: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                                            <div style="width: 10px; height: 10px; border-radius: 50%; background: var(--vscode-focusBorder); display: none;" class="dot"></div>
                                        </div>
                                        <input type="radio" name="pipelineStep" value="8" id="step8" checked style="display: none;">
                                        <div style="flex: 1;">
                                            <label for="step8" style="cursor: pointer; font-size: 0.95em; font-weight: 600; display: block; margin-bottom: 2px;">📊 Generate Insights & Dashboard</label>
                                            <div style="font-size: 0.85em; color: var(--vscode-descriptionForeground);">Create insights summary and open dashboard view</div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid var(--vscode-panel-border); display: flex; gap: 10px;">
                                <button class="action-button primary" onclick="startLaunch()" style="padding: 8px 16px; font-size: 13px; border: none; border-radius: 2px; cursor: pointer; background-color: var(--vscode-button-background); color: var(--vscode-button-foreground);">\ud83d\ude80 Start Analysis</button>
                                <button class="action-button secondary" onclick="showWelcome()" style="padding: 8px 16px; font-size: 13px; border: none; border-radius: 2px; cursor: pointer; background-color: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground);">Cancel</button>
                            </div>
                        </div>
                    \`;
                    
                    // Populate mail folders with checkboxes
                    const folderList = document.getElementById('folderList');
                    if (folderList && mailFolders.length > 0) {
                        folderList.innerHTML = mailFolders.map((folder, index) => {
                            const isInbox = folder.displayName.toLowerCase() === 'inbox';
                            const checked = isInbox ? 'checked' : '';
                            const unreadBadge = folder.unreadItemCount > 0 ? ' (' + folder.unreadItemCount + ' unread)' : '';
                            const selectedStyle = isInbox ? 'background-color: var(--vscode-list-activeSelectionBackground); border: 1px solid var(--vscode-focusBorder);' : 'border: 1px solid transparent;';
                            return '<label class="folder-item" style="display: flex; align-items: center; padding: 8px; cursor: pointer; border-radius: 4px; margin-bottom: 4px; transition: all 0.15s; ' + selectedStyle + '" data-folder-id="' + folder.id + '">' +
                                '<input type="checkbox" class="folder-checkbox" value="' + folder.id + '" data-name="' + escapeHtml(folder.displayName) + '" ' + checked + ' style="margin-right: 8px;" onchange="toggleFolderSelection(this)">' +
                                '<span style="flex: 1; font-weight: ' + (isInbox ? '600' : '400') + ';">' + escapeHtml(folder.displayName) + '</span>' +
                                '<span style="color: var(--vscode-descriptionForeground); font-size: 0.85em;">' + unreadBadge + '</span>' +
                                '</label>';
                        }).join('');
                    }
                    
                    // Add toggle function for visual feedback
                    window.toggleFolderSelection = function(checkbox) {
                        const label = checkbox.closest('.folder-item');
                        if (checkbox.checked) {
                            label.style.backgroundColor = 'var(--vscode-list-activeSelectionBackground)';
                            label.style.border = '1px solid var(--vscode-focusBorder)';
                            label.querySelector('span').style.fontWeight = '600';
                        } else {
                            label.style.backgroundColor = 'transparent';
                            label.style.border = '1px solid transparent';
                            label.querySelector('span').style.fontWeight = '400';
                        }
                        updateSelectedFoldersSummary();
                    };
                    
                    // Function to update selected folders summary
                    window.updateSelectedFoldersSummary = function() {
                        const selectedCheckboxes = document.querySelectorAll('.folder-checkbox:checked');
                        const summary = document.getElementById('selectedFoldersSummary');
                        if (!summary) return;
                        
                        if (selectedCheckboxes.length === 0) {
                            summary.innerHTML = '<span style="color: var(--vscode-errorForeground);">⚠️ No folders selected</span>';
                        } else {
                            const folderNames = Array.from(selectedCheckboxes).map(cb => cb.getAttribute('data-name'));
                            summary.innerHTML = '<strong>Selected (' + selectedCheckboxes.length + '):</strong> ' + folderNames.join(', ');
                        }
                    };
                    
                    // Initialize summary
                    updateSelectedFoldersSummary();
                    
                    // Initialize default pipeline selection (all steps)
                    selectStep(8);
                }

                function handleTimeRangeChange() {
                    const timeRange = document.getElementById('timeRange').value;
                    const customDateRange = document.getElementById('customDateRange');
                    
                    if (timeRange === 'custom') {
                        customDateRange.style.display = 'block';
                        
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
                        customDateRange.style.display = 'none';
                    }
                }

                function handleEmailCountChange() {
                    const maxEmailCount = document.getElementById('maxEmailCount').value;
                    const customCountInput = document.getElementById('customCountInput');
                    
                    if (maxEmailCount === 'custom') {
                        customCountInput.style.display = 'block';
                        setTimeout(() => document.getElementById('customCount').focus(), 100);
                    } else {
                        customCountInput.style.display = 'none';
                    }
                }

                function selectStep(stepNumber) {
                    // Map user-friendly steps: 3 (retrieve), 5 (analyze), 8 (insights)
                    const steps = [3, 5, 8];
                    const stepIndex = steps.indexOf(stepNumber);
                    
                    // Update visual indicators and highlighting for all steps
                    steps.forEach((step, index) => {
                        const stepElement = document.getElementById('step' + step);
                        const indicator = document.getElementById('indicator' + step);
                        
                        if (stepElement) {
                            const parentElement = stepElement.parentElement;
                            const dot = indicator?.querySelector('.dot');
                            
                            if (index <= stepIndex) {
                                // This step will be executed - show dot and highlight
                                parentElement.style.borderColor = 'var(--vscode-focusBorder)';
                                parentElement.style.backgroundColor = 'var(--vscode-list-activeSelectionBackground)';
                                if (dot) {
                                    dot.style.display = 'block';
                                }
                                if (indicator) {
                                    indicator.style.borderColor = 'var(--vscode-focusBorder)';
                                }
                                if (index === stepIndex) {
                                    stepElement.checked = true;
                                }
                            } else {
                                // This step will NOT be executed - hide dot and remove highlight
                                parentElement.style.borderColor = 'var(--vscode-panel-border)';
                                parentElement.style.backgroundColor = 'var(--vscode-editor-background)';
                                if (dot) {
                                    dot.style.display = 'none';
                                }
                                if (indicator) {
                                    indicator.style.borderColor = 'var(--vscode-panel-border)';
                                }
                            }
                        }
                    });
                }

                function startLaunch() {
                    const timeRange = document.getElementById('timeRange').value;
                    const maxEmailCountSelect = document.getElementById('maxEmailCount').value;
                    const readFilter = document.getElementById('readFilter').value;
                    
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
                    
                    // Get selected folders from checkboxes
                    const folderCheckboxes = document.querySelectorAll('.folder-checkbox:checked');
                    if (folderCheckboxes.length === 0) {
                        alert('Please select at least one mail folder');
                        return;
                    }
                    
                    const folderIds = Array.from(folderCheckboxes).map(cb => cb.value);
                    const folderNames = Array.from(folderCheckboxes).map(cb => cb.getAttribute('data-name'));
                    
                    // Get selected pipeline step
                    const selectedStep = document.querySelector('input[name="pipelineStep"]:checked');
                    const stepsToExecute = selectedStep ? parseInt(selectedStep.value) : 8;
                    
                    const options = {
                        timeRange: timeRange,
                        folderId: folderIds.length === 1 ? folderIds[0] : folderIds,
                        folderName: folderNames.length === 1 ? folderNames[0] : folderNames,
                        maxEmailCount: maxEmailCount,
                        stepsToExecute: stepsToExecute,
                        readFilter: readFilter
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
                    
                    vscode.postMessage({ command: 'launchWithOptions', options });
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

                function showEmails(emailsWithAnalysis, hasAnalysis, subjectGroups = []) {
                    console.log('showEmails called with:', {
                        emailCount: emailsWithAnalysis.length,
                        hasAnalysis,
                        subjectGroupsCount: subjectGroups.length,
                        isRestoringFromState
                    });
                    
                    // Hide progress banner when showing emails
                    const progressBanner = document.getElementById('progressBanner');
                    if (progressBanner) {
                        progressBanner.classList.remove('visible');
                    }
                    
                    const contentDiv = document.getElementById('content');
                    const existingList = contentDiv.querySelector('.email-list');
                    
                    // Determine if we should animate and auto-collapse:
                    // 1. First time showing unanalyzed emails (step #2) - animate in, don't auto-collapse
                    // 2. Transitioning from unanalyzed to analyzed list (step #4) - animate transition, auto-collapse low/minimal ONCE
                    // 3. Returning from dashboard - no animation, preserve fold state
                    // 4. Restoring from saved state (other extension) - ALWAYS animate, preserve fold state
                    let shouldAnimate = false;
                    let shouldAutoCollapse = false;
                    
                    if (isRestoringFromState) {
                        // Case 4: Restoring from saved state - ALWAYS animate, no auto-collapse
                        shouldAnimate = true;
                        shouldAutoCollapse = false;
                        isRestoringFromState = false; // Reset flag
                    } else if (hasAnalysis && !hasShownAnalyzedList) {
                        // Case 2: First time showing analyzed list - animate transition and auto-collapse ONCE
                        if (existingList) {
                            // Fade out old list, then fade in new analyzed list
                            existingList.classList.add('email-list-transition-out');
                            setTimeout(() => {
                                renderEmailList(contentDiv, emailsWithAnalysis, hasAnalysis, subjectGroups, true, true);
                            }, 400);
                            hasShownAnalyzedList = true;
                            return;
                        } else {
                            // No existing list, just fade in
                            shouldAnimate = true;
                            shouldAutoCollapse = true;
                            hasShownAnalyzedList = true;
                        }
                    } else if (!hasShownAnyEmailList && !hasAnalysis) {
                        // Case 1: First time showing unanalyzed emails after start analysis - animate in
                        shouldAnimate = true;
                        shouldAutoCollapse = false;
                        hasShownAnyEmailList = true;
                    } else {
                        // Case 3: Returning from dashboard or subsequent displays - no animation, preserve fold state
                        shouldAnimate = false;
                        shouldAutoCollapse = false;
                    }
                    
                    renderEmailList(contentDiv, emailsWithAnalysis, hasAnalysis, subjectGroups, shouldAnimate, shouldAutoCollapse);
                }
                
                function renderEmailList(contentDiv, emailsWithAnalysis, hasAnalysis, subjectGroups, shouldAnimate = false, shouldAutoCollapse = false) {
                    let html = '<div class="email-list' + (shouldAnimate ? ' email-list-transition-in' : '') + '">';
                    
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
                            
                            // If only one email, show it as standalone without group header
                            if (items.length === 1) {
                                html += '<div class="standalone-email">';
                                html += '<div class="standalone-subject" title="' + escapeHtml(subject) + '">';
                                html += '<span class="standalone-subject-title">' + escapeHtml(subject) + '</span>';
                                html += '<span class="standalone-subject-date">' + timeRange + '</span>';
                                html += '</div>';
                                html += renderEmail(items[0]);
                                html += '</div>';
                            } else {
                                // Multiple emails - show as collapsible group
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
                            }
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
                            
                            if (subjectGroups.length > 0) {
                                // Use LLM-suggested groups
                                itemsWithPriority.forEach(item => {
                                    const groupId = item.analysis?.groupId;
                                    const group = subjectGroups.find(g => g.groupId === groupId);
                                    const groupKey = group ? group.groupTitle : (item.email.subject || 'No Subject');
                                    
                                    if (!groupedBySubject[groupKey]) {
                                        groupedBySubject[groupKey] = [];
                                    }
                                    groupedBySubject[groupKey].push(item);
                                });
                            } else {
                                // Fallback to exact subject matching
                                itemsWithPriority.forEach(item => {
                                    const subject = item.email.subject || 'No Subject';
                                    if (!groupedBySubject[subject]) {
                                        groupedBySubject[subject] = [];
                                    }
                                    groupedBySubject[subject].push(item);
                                });
                            }
                            
                            // Sort each subject group by time descending
                            Object.keys(groupedBySubject).forEach(subject => {
                                groupedBySubject[subject].sort((a, b) => 
                                    new Date(b.email.receivedDateTime).getTime() - new Date(a.email.receivedDateTime).getTime()
                                );
                            });
                            
                            // Sort subject groups by most recent email
                            const sortedSubjects = Object.keys(groupedBySubject).sort((a, b) => {
                                const latestA = new Date(groupedBySubject[a][0].email.receivedDateTime).getTime();
                                const latestB = new Date(groupedBySubject[b][0].email.receivedDateTime).getTime();
                                return latestB - latestA;
                            });
                            
                            // Render priority section
                            const priorityGroupId = 'priority-' + priority;
                            const shouldCollapse = shouldAutoCollapse && (priority === 'low' || priority === 'minimal');
                            html += '<div class="priority-section' + (shouldAnimate ? ' animated' : '') + '" data-group-id="' + priorityGroupId + '">';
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
                            sortedSubjects.forEach((subject, index) => {
                                const items = groupedBySubject[subject];
                                const groupId = 'group-' + priority + '-' + index;
                                const timeRange = getTimeRange(items);
                                
                                // If only one email, show it as standalone without group header
                                if (items.length === 1) {
                                    html += '<div class="standalone-email">';
                                    html += '<div class="standalone-subject" title="' + escapeHtml(subject) + '">';
                                    html += '<span class="standalone-subject-title">' + escapeHtml(subject) + '</span>';
                                    html += '<span class="standalone-subject-date">' + timeRange + '</span>';
                                    html += '</div>';
                                    html += renderEmail(items[0]);
                                    html += '</div>';
                                } else {
                                    // Multiple emails - show as collapsible group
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
                                }
                            });
                            
                            html += '</div>'; // Close priority group-content
                            html += '</div>'; // Close priority-section
                        });
                    }

                    html += '</div>';
                    contentDiv.innerHTML = html;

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
                    const day = String(date.getDate()).padStart(2, '0');
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const year = date.getFullYear();
                    return day + '/' + month + '/' + year;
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
                
                function filterEmailList(filterType, category, emailIds) {
                    console.log('Filtering emails:', { filterType, category, emailIdsCount: emailIds.length });
                    
                    // Store filter state
                    currentFilterEmailIds = emailIds;
                    currentFilterType = filterType;
                    currentFilterCategory = category;
                    
                    // Get the email list container
                    const emailListDiv = document.querySelector('.email-list');
                    if (!emailListDiv) {
                        console.warn('No email list found to filter');
                        return;
                    }
                    
                    // Hide emails not in the filter
                    const allEmailItems = emailListDiv.querySelectorAll('.email-item');
                    let visibleCount = 0;
                    
                    allEmailItems.forEach(item => {
                        const emailId = item.getAttribute('data-email-id');
                        if (emailIds.includes(emailId)) {
                            item.style.display = '';
                            visibleCount++;
                        } else {
                            item.style.display = 'none';
                        }
                    });
                    
                    // Hide all empty groups and priority sections - need to check after filtering emails
                    setTimeout(() => {
                        // STEP 1: Process second level - subject groups (.subject-group and .standalone-email)
                        // Hide subject groups with no visible emails and update their count badges
                        const allSubjectGroups = emailListDiv.querySelectorAll('.subject-group');
                        allSubjectGroups.forEach(group => {
                            const visibleEmails = Array.from(group.querySelectorAll('.email-item')).filter(
                                item => item.style.display !== 'none'
                            );
                            if (visibleEmails.length === 0) {
                                group.style.display = 'none';
                            } else {
                                group.style.display = '';
                                // Update count badge to show filtered count
                                const countBadge = group.querySelector('.count-badge');
                                if (countBadge) {
                                    countBadge.textContent = visibleEmails.length.toString();
                                }
                            }
                        });
                        
                        // Handle standalone emails (single email without grouping)
                        const allStandaloneEmails = emailListDiv.querySelectorAll('.standalone-email');
                        allStandaloneEmails.forEach(standalone => {
                            const emailItem = standalone.querySelector('.email-item');
                            if (emailItem && emailItem.style.display === 'none') {
                                standalone.style.display = 'none';
                            } else {
                                standalone.style.display = '';
                            }
                        });
                        
                        // STEP 2: Process first level - priority sections
                        // Only show priority sections that have at least one visible subject group
                        const allPrioritySections = emailListDiv.querySelectorAll('.priority-section');
                        allPrioritySections.forEach(section => {
                            // Check how many subject groups (second level) are visible
                            const visibleSubjectGroups = Array.from(section.querySelectorAll('.subject-group, .standalone-email')).filter(
                                group => group.style.display !== 'none'
                            );
                            
                            // If no visible subject groups, hide the entire priority section
                            if (visibleSubjectGroups.length === 0) {
                                section.style.display = 'none';
                            } else {
                                section.style.display = '';
                                // Update priority section count badge with total visible emails
                                const visibleEmails = Array.from(section.querySelectorAll('.email-item')).filter(
                                    item => item.style.display !== 'none'
                                );
                                const countBadge = section.querySelector('.priority-header .count-badge');
                                if (countBadge) {
                                    countBadge.textContent = visibleEmails.length.toString();
                                }
                            }
                        });
                        
                        // Show hint message
                        showFilterHint();
                    }, 0);
                }
                
                function clearEmailFilter() {
                    console.log('Clearing email filter');
                    
                    // Clear filter state
                    currentFilterEmailIds = null;
                    currentFilterType = null;
                    currentFilterCategory = null;
                    
                    // Get the email list container
                    const emailListDiv = document.querySelector('.email-list');
                    if (!emailListDiv) {
                        console.warn('No email list found');
                        return;
                    }
                    
                    // Show all emails
                    const allEmailItems = emailListDiv.querySelectorAll('.email-item');
                    allEmailItems.forEach(item => {
                        item.style.display = '';
                    });
                    
                    // Show all groups and sections
                    const allSections = emailListDiv.querySelectorAll('.priority-section, .subject-group, .standalone-email');
                    allSections.forEach(section => {
                        section.style.display = '';
                    });
                    
                    // Restore original count badges
                    document.querySelectorAll('.subject-group').forEach(group => {
                        const countBadge = group.querySelector('.count-badge');
                        if (countBadge) {
                            const allEmails = group.querySelectorAll('.email-item');
                            countBadge.textContent = allEmails.length.toString();
                        }
                    });
                    
                    document.querySelectorAll('.priority-section').forEach(section => {
                        const countBadge = section.querySelector('.priority-header .count-badge');
                        if (countBadge) {
                            const allEmails = section.querySelectorAll('.email-item');
                            countBadge.textContent = allEmails.length.toString();
                        }
                    });
                    
                    // Hide hint message
                    hideFilterHint();
                }
                
                function showFilterIndicator(filterType, category, count) {
                    // Remove existing indicator if any
                    hideFilterIndicator();
                    
                    // Create new indicator
                    const emailListDiv = document.querySelector('.email-list');
                    if (!emailListDiv) return;
                    
                    const indicator = document.createElement('div');
                    indicator.id = 'filterIndicator';
                    indicator.style.cssText = 'padding: 12px; background-color: var(--vscode-inputValidation-infoBorder); color: var(--vscode-input-foreground); border-radius: 4px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;';
                    
                    const filterTypeLabel = filterType === 'actionPlan' ? 'Action Plan' : 'Category';
                    indicator.innerHTML = \`
                        <span>📌 Filtered by \${filterTypeLabel}: <strong>\${escapeHtml(category)}</strong> (\${count} email\${count !== 1 ? 's' : ''})</span>
                        <button onclick="vscode.postMessage({ command: 'requestClearFilter' })" style="background: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; padding: 4px 12px; border-radius: 3px; cursor: pointer; font-size: 12px;">Clear Filter</button>
                    \`;
                    
                    // Insert at the top of the email list
                    emailListDiv.insertBefore(indicator, emailListDiv.firstChild);
                }
                
                function hideFilterIndicator() {
                    const indicator = document.getElementById('filterIndicator');
                    if (indicator) {
                        indicator.remove();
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
                    if (analysis && analysis.categories && analysis.categories.length > 0) {
                        html += \`<div class="email-categories">\`;
                        analysis.categories.forEach(cat => {
                            html += \`<span class="email-category">\${escapeHtml(cat)}</span>\`;
                        });
                        html += \`</div>\`;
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

                function showHistoryList(historyList, error) {
                    let html = \`
                        <div style="padding: 20px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                                <h1 style="font-size: 18px; margin: 0;">Insight History</h1>
                                \${(!error && historyList && historyList.length > 0) ? '<button onclick="deleteAllHistory()" class="delete-btn" style="padding: 6px 12px; font-size: 12px; border: none; border-radius: 3px; cursor: pointer; background-color: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground);" title="Delete all history">Delete All</button>' : ''}
                            </div>
                    \`;

                    if (error) {
                        html += \`
                            <div class="error" style="padding: 15px; background: var(--vscode-inputValidation-errorBackground); border: 1px solid var(--vscode-errorForeground); border-radius: 4px; margin-bottom: 20px;">
                                \${escapeHtml(error)}
                            </div>
                        \`;
                    }

                    if (!historyList || historyList.length === 0) {
                        html += \`
                            <p style="color: var(--vscode-descriptionForeground); margin: 20px 0;">
                                No insight history found. Generate your first insight to see it here.
                            </p>
                        \`;
                    } else {
                        html += \`<div class="email-list">\`;
                        
                        historyList.forEach((history, index) => {
                            const folderDisplay = Array.isArray(history.folderName) 
                                ? history.folderName.map(name => escapeHtml(name)).join(', ') 
                                : escapeHtml(history.folderName);
                            
                            html += \`<div class="email-item" data-email-id="\${history.id}" onclick="loadHistoryItem('\${history.id}')">
                                <div class="read-indicator read"></div>
                                <div class="email-content">
                                    <div class="email-subject">\${escapeHtml(history.displayName)}</div>
                                    <div class="email-from">\${history.emailCount} emails • \${folderDisplay}</div>
                                    <div class="email-date">\${escapeHtml(history.timeRange)}</div>
                                    <div class="email-categories">
                                        <button onclick="deleteHistoryItemWithStop(event, '\${history.id}')" 
                                                class="delete-btn"
                                                style="padding: 4px 10px; font-size: 11px; border: none; border-radius: 3px; cursor: pointer; background-color: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground);"
                                                title="Delete this history">
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </div>\`;
                        });
                        
                        html += \`</div>\`;
                    }

                    html += \`
                    </div>
                    \`;

                    document.getElementById('content').innerHTML = html;
                }

                function loadHistoryItem(historyId) {
                    vscode.postMessage({ command: 'loadHistory', historyId: historyId });
                }

                function deleteHistoryItem(historyId) {
                    vscode.postMessage({ command: 'deleteHistory', historyId: historyId });
                }

                function deleteAllHistory() {
                    vscode.postMessage({ command: 'deleteAllHistory' });
                }

                function deleteHistoryItemWithStop(event, historyId) {
                    event.stopPropagation();
                    event.preventDefault();
                    deleteHistoryItem(historyId);
                }

                function showHistoryView() {
                    vscode.postMessage({ command: 'showHistory' });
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
