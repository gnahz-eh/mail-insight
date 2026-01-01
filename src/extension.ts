import * as vscode from 'vscode';
import { SettingsManager } from './services/settingsManager';
import { OutlookService } from './services/outlookService';
import { LLMService } from './services/llmService';
import { HistoryManager } from './services/historyManager';
import { SidebarViewProvider } from './providers/sidebarViewProvider';
import { SettingsViewProvider } from './providers/settingsViewProvider';
import { DashboardViewProvider } from './providers/DashboardViewProvider';
import { LaunchOptionsViewProvider } from './providers/launchOptionsViewProvider';
import { EmailInsightsOrchestrator } from './orchestrators/emailInsightsOrchestrator';
import { LaunchOptions } from './types';

export function activate(context: vscode.ExtensionContext) {
    console.log('Outlook Mail Insight extension is now active!');

    // Initialize services
    const settingsManager = SettingsManager.getInstance(context);
    const historyManager = HistoryManager.getInstance(context);
    const outlookService = new OutlookService(settingsManager);
    const llmService = new LLMService();

    // Initialize view providers
    const dashboardProvider = new DashboardViewProvider(context.extensionUri);
    const sidebarProvider = new SidebarViewProvider(context.extensionUri, context, dashboardProvider);
    const settingsViewProvider = new SettingsViewProvider(context.extensionUri, settingsManager, context, outlookService);
    const launchOptionsProvider = new LaunchOptionsViewProvider(context.extensionUri);
    
    // Connect dashboard to sidebar for interactive filtering
    dashboardProvider.setSidebarProvider(sidebarProvider);

    // Initialize orchestrator
    const orchestrator = new EmailInsightsOrchestrator(
        outlookService,
        llmService,
        settingsManager,
        sidebarProvider,
        dashboardProvider  // Add this parameter
    );

    // Connect orchestrator to sidebar for status checking
    sidebarProvider.setOrchestrator(orchestrator);

    // Register sidebar view
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            SidebarViewProvider.viewType,
            sidebarProvider
        )
    );

    // Register command: Show Home
    context.subscriptions.push(
        vscode.commands.registerCommand('mailInsights.showHome', () => {
            sidebarProvider.showWelcome();
        })
    );

    // Register command: Reload Services (internal, called after settings change)
    context.subscriptions.push(
        vscode.commands.registerCommand('mailInsights.reloadServices', () => {
            // Reinitialize services with updated settings
            settingsManager.reload();
            outlookService.resetClient();
        })
    );

    // Register command: Open Settings
    context.subscriptions.push(
        vscode.commands.registerCommand('mailInsights.openSettings', () => {
            sidebarProvider.showSettings();
        })
    );

    // Register command: Launch Analysis
    context.subscriptions.push(
        vscode.commands.registerCommand('mailInsights.launchAnalysis', async () => {
            try {
                // Check if another analysis is already running
                if (orchestrator.isAnalysisRunning()) {
                    const result = await vscode.window.showWarningMessage(
                        'An analysis is already in progress. Do you want to stop it and start a new one?',
                        { modal: true },
                        'Yes',
                        'No'
                    );
                    if (result !== 'Yes') {
                        return;
                    }
                    // Cancel the current analysis
                    orchestrator.cancelAnalysis();
                }

                // Check if settings are configured
                if (!settingsManager.hasAccessToken()) {
                    const result = await vscode.window.showWarningMessage(
                        'Please configure your Outlook access token in settings first.',
                        'Open Settings'
                    );
                    if (result === 'Open Settings') {
                        sidebarProvider.showSettings();
                    }
                    return;
                }

                // Check if LLM is available
                const llmAvailable = await llmService.isAvailable();
                if (!llmAvailable) {
                    vscode.window.showErrorMessage(
                        'No language model available. Please ensure GitHub Copilot is installed and active.'
                    );
                    return;
                }

                // Fetch mail folders and show launch options in sidebar
                await vscode.window.withProgress(
                    {
                        location: vscode.ProgressLocation.Notification,
                        title: 'Loading mail folders...',
                        cancellable: false
                    },
                    async (progress) => {
                        const folders = await outlookService.listMailFolders();
                        sidebarProvider.setMailFolders(folders);
                        sidebarProvider.showLaunchOptions();
                    }
                );

            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : String(error);
                vscode.window.showErrorMessage(`Failed to launch analysis: ${errorMessage}`);
                sidebarProvider.showError(errorMessage);
            }
        })
    );

    // Register command: Execute Launch with Options
    context.subscriptions.push(
        vscode.commands.registerCommand('mailInsights.executeLaunch', async (options: LaunchOptions) => {
            await orchestrator.runAnalysis(options);
        })
    );

    // Register command: Clear State
    context.subscriptions.push(
        vscode.commands.registerCommand('mailInsights.clearState', async () => {
            const confirmation = await vscode.window.showWarningMessage(
                'This will clear all stored data and reset the extension to initial state. Continue?',
                { modal: true },
                'Yes, Clear All',
                'Cancel'
            );
            
            if (confirmation === 'Yes, Clear All') {
                await sidebarProvider.clearAllState();
            }
        })
    );

    // Register command: Show Last Insight
    context.subscriptions.push(
        vscode.commands.registerCommand('mailInsights.showLastInsight', () => {
            sidebarProvider.showLastInsight();
        })
    );

    // Register command: Show History
    context.subscriptions.push(
        vscode.commands.registerCommand('mailInsights.showHistory', async () => {
            await sidebarProvider.showHistory();
        })
    );

    // Register legacy command for backwards compatibility
    context.subscriptions.push(
        vscode.commands.registerCommand('outlook-mail-insight.analyzeEmails', async () => {
            await vscode.commands.executeCommand('mailInsights.launchAnalysis');
        })
    );

    // Register command: AI Format Content (from editor selection)
    context.subscriptions.push(
        vscode.commands.registerCommand('mailInsights.aiFormatContent', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage('Please select some text in an editor to format.');
                return;
            }

            const selection = editor.selection;
            const selectedText = editor.document.getText(selection);

            if (!selectedText || selectedText.trim().length === 0) {
                vscode.window.showWarningMessage('Please select some text to format.');
                return;
            }

            await formatContentWithAI(selectedText, editor, selection);
        })
    );

    // Register command: AI Format Email (from webview button)
    context.subscriptions.push(
        vscode.commands.registerCommand('mailInsights.aiFormatEmail', async (emailContent: string) => {
            await formatEmailContent(emailContent);
        })
    );

    // Helper function for formatting content with diff view
    async function formatContentWithAI(
        content: string,
        editor: vscode.TextEditor,
        selection: vscode.Selection
    ) {
        // Check if LLM is available
        const llmAvailable = await llmService.isAvailable();
        if (!llmAvailable) {
            vscode.window.showErrorMessage(
                'No language model available. Please ensure GitHub Copilot is installed and active.'
            );
            return;
        }

        await vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title: 'AI Formatting Content',
                cancellable: true
            },
            async (progress, token) => {
                try {
                    progress.report({ message: 'Analyzing and formatting content...' });
                    
                    const formattedContent = await llmService.formatContent(content, token);

                    if (token.isCancellationRequested) {
                        return;
                    }

                    // Create temporary documents for diff view
                    const originalDoc = await vscode.workspace.openTextDocument({
                        content: content,
                        language: editor.document.languageId
                    });

                    const formattedDoc = await vscode.workspace.openTextDocument({
                        content: formattedContent,
                        language: editor.document.languageId
                    });

                    // Show diff view
                    await vscode.commands.executeCommand(
                        'vscode.diff',
                        originalDoc.uri,
                        formattedDoc.uri,
                        'Original ↔ AI Formatted (Review changes)'
                    );

                    // Prompt user to accept changes
                    const choice = await vscode.window.showInformationMessage(
                        'Review the formatted content in the diff view. Would you like to apply these changes?',
                        'Apply Changes',
                        'Cancel'
                    );

                    if (choice === 'Apply Changes') {
                        // Replace selected text with formatted content
                        await editor.edit(editBuilder => {
                            editBuilder.replace(selection, formattedContent);
                        });

                        vscode.window.showInformationMessage('Content formatted successfully!');
                    }
                } catch (error) {
                    vscode.window.showErrorMessage(
                        `Failed to format content: ${error instanceof Error ? error.message : String(error)}`
                    );
                }
            }
        );
    }

    // Helper function for formatting email content from webview
    async function formatEmailContent(emailContent: string) {
        // Check if LLM is available
        const llmAvailable = await llmService.isAvailable();
        if (!llmAvailable) {
            vscode.window.showErrorMessage(
                'No language model available. Please ensure GitHub Copilot is installed and active.'
            );
            return;
        }

        await vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title: 'AI Formatting Email Content',
                cancellable: true
            },
            async (progress, token) => {
                try {
                    progress.report({ message: 'Analyzing and formatting email...' });
                    
                    const formattedContent = await llmService.formatContent(emailContent, token);

                    if (token.isCancellationRequested) {
                        return;
                    }

                    // Create a new webview panel to display the formatted content
                    const panel = vscode.window.createWebviewPanel(
                        'formattedEmailContent',
                        '✨ AI Formatted Email',
                        vscode.ViewColumn.Beside, // Open beside the current column
                        {
                            enableScripts: false,
                            retainContextWhenHidden: false
                        }
                    );

                    // Build HTML content for the formatted email
                    panel.webview.html = `<!DOCTYPE html>
                    <html lang="en">
                    <head>
                        <meta charset="UTF-8">
                        <meta name="viewport" content="width=device-width, initial-scale=1.0">
                        <title>AI Formatted Email</title>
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
                            .formatted-header {
                                border-bottom: 2px solid var(--vscode-panel-border);
                                padding-bottom: 15px;
                                margin-bottom: 20px;
                            }
                            .formatted-header h1 {
                                margin: 0;
                                color: var(--vscode-textLink-foreground);
                                font-size: 24px;
                            }
                            .formatted-body {
                                border: 1px solid var(--vscode-panel-border);
                                border-radius: 4px;
                                padding: 15px;
                                background-color: var(--vscode-editor-background);
                            }
                        </style>
                    </head>
                    <body>
                        <div class="formatted-header">
                            <h1>✨ AI Formatted Email Content</h1>
                        </div>
                        <div class="formatted-body">
                            ${formattedContent}
                        </div>
                    </body>
                    </html>`;

                    vscode.window.showInformationMessage(
                        'Email content formatted successfully! The formatted version is displayed in the new panel.'
                    );
                } catch (error) {
                    vscode.window.showErrorMessage(
                        `Failed to format content: ${error instanceof Error ? error.message : String(error)}`
                    );
                }
            }
        );
    }

    console.log('Outlook Mail Insight extension activated successfully');
}

export function deactivate() {
    console.log('Outlook Mail Insight extension deactivated');
}

