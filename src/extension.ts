import * as vscode from 'vscode';
import { SettingsManager } from './services/settingsManager';
import { OutlookService } from './services/outlookService';
import { LLMService } from './services/llmService';
import { SidebarViewProvider } from './providers/sidebarViewProvider';
import { SettingsViewProvider } from './providers/settingsViewProvider';
import { LaunchOptionsViewProvider } from './providers/launchOptionsViewProvider';
import { EmailInsightsOrchestrator } from './orchestrators/emailInsightsOrchestrator';
import { LaunchOptions } from './types';

export function activate(context: vscode.ExtensionContext) {
    console.log('Outlook Mail Insight extension is now active!');

    // Initialize services
    const settingsManager = SettingsManager.getInstance(context);
    const outlookService = new OutlookService(settingsManager);
    const llmService = new LLMService();

    // Initialize view providers
    const sidebarProvider = new SidebarViewProvider(context.extensionUri);
    const settingsViewProvider = new SettingsViewProvider(context.extensionUri, settingsManager);
    const launchOptionsProvider = new LaunchOptionsViewProvider(context.extensionUri);

    // Initialize orchestrator
    const orchestrator = new EmailInsightsOrchestrator(
        outlookService,
        llmService,
        settingsManager,
        sidebarProvider
    );

    // Register sidebar view
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            SidebarViewProvider.viewType,
            sidebarProvider
        )
    );

    // Register command: Open Settings
    context.subscriptions.push(
        vscode.commands.registerCommand('mailInsights.openSettings', () => {
            settingsViewProvider.show();
        })
    );

    // Register command: Launch Analysis
    context.subscriptions.push(
        vscode.commands.registerCommand('mailInsights.launchAnalysis', async () => {
            try {
                // Check if settings are configured
                if (!settingsManager.hasAccessToken()) {
                    const result = await vscode.window.showWarningMessage(
                        'Please configure your Outlook access token in settings first.',
                        'Open Settings'
                    );
                    if (result === 'Open Settings') {
                        settingsViewProvider.show();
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

                // Fetch mail folders first
                sidebarProvider.showLoading('Loading mail folders...');
                const folders = await outlookService.listMailFolders();
                launchOptionsProvider.setMailFolders(folders);

                // Set up launch callback
                launchOptionsProvider.setOnLaunchCallback(async (options: LaunchOptions) => {
                    await orchestrator.runAnalysis(options);
                });

                // Show launch options
                launchOptionsProvider.show();

            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : String(error);
                vscode.window.showErrorMessage(`Failed to launch analysis: ${errorMessage}`);
                sidebarProvider.showError(errorMessage);
            }
        })
    );

    // Register command: Refresh
    context.subscriptions.push(
        vscode.commands.registerCommand('mailInsights.refresh', () => {
            sidebarProvider.showWelcome();
            vscode.window.showInformationMessage('Mail Insights refreshed');
        })
    );

    // Register legacy command for backwards compatibility
    context.subscriptions.push(
        vscode.commands.registerCommand('outlook-mail-insight.analyzeEmails', async () => {
            await vscode.commands.executeCommand('mailInsights.launchAnalysis');
        })
    );

    console.log('Outlook Mail Insight extension activated successfully');
}

export function deactivate() {
    console.log('Outlook Mail Insight extension deactivated');
}

