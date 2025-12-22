import * as vscode from 'vscode';
import { OutlookService } from '../services/outlookService';
import { LLMService } from '../services/llmService';
import { SettingsManager } from '../services/settingsManager';
import { PromptTemplates } from '../templates/promptTemplates';
import { SidebarViewProvider } from '../providers/sidebarViewProvider';
import { 
    LaunchOptions, 
    TimeRangeOption, 
    Email, 
    ExtendedUserProfile, 
    EmailAnalysisResult,
    AnalysisResponse,
    EmailInsights 
} from '../types';

export class EmailInsightsOrchestrator {
    private outlookService: OutlookService;
    private llmService: LLMService;
    private settingsManager: SettingsManager;
    private sidebarProvider: SidebarViewProvider;
    private cancellationTokenSource?: vscode.CancellationTokenSource;

    constructor(
        outlookService: OutlookService,
        llmService: LLMService,
        settingsManager: SettingsManager,
        sidebarProvider: SidebarViewProvider
    ) {
        this.outlookService = outlookService;
        this.llmService = llmService;
        this.settingsManager = settingsManager;
        this.sidebarProvider = sidebarProvider;
    }

    /**
     * Main orchestration method that runs the entire analysis process
     */
    public async runAnalysis(options: LaunchOptions): Promise<void> {
        this.cancellationTokenSource = new vscode.CancellationTokenSource();
        const token = this.cancellationTokenSource.token;

        try {
            await vscode.window.withProgress(
                {
                    location: vscode.ProgressLocation.Notification,
                    title: 'Email Insights Analysis',
                    cancellable: true
                },
                async (progress: vscode.Progress<{ message?: string; increment?: number }>, cancelToken: vscode.CancellationToken) => {
                    cancelToken.onCancellationRequested(() => {
                        this.cancellationTokenSource?.cancel();
                    });

                    // Step 1: Get user profile
                    progress.report({ increment: 0, message: 'Fetching user profile...' });
                    this.sidebarProvider.updateProgress('Step 1/8', 10, 'Fetching user profile...');
                    
                    const userProfile = await this.getUserProfile();
                    if (token.isCancellationRequested) { return; }

                    // Step 2: List mail folders (already done, but we log it)
                    progress.report({ increment: 10, message: 'Validating mail folders...' });
                    this.sidebarProvider.updateProgress('Step 2/8', 20, 'Validating mail folders...');
                    
                    // Folder already selected in options
                    if (token.isCancellationRequested) { return; }

                    // Step 3: Retrieve emails
                    progress.report({ increment: 10, message: 'Retrieving emails...' });
                    this.sidebarProvider.updateProgress('Step 3/8', 30, 'Retrieving emails...');
                    
                    const emails = await this.retrieveEmails(options, (retrieved, total) => {
                        progress.report({ 
                            message: `Retrieving emails... (${retrieved}/${total})` 
                        });
                    });
                    
                    if (token.isCancellationRequested) { return; }

                    if (emails.length === 0) {
                        vscode.window.showInformationMessage('No emails found in the selected time range.');
                        this.sidebarProvider.showWelcome();
                        return;
                    }

                    // Show emails in sidebar (without analysis initially)
                    this.sidebarProvider.showEmails(emails);

                    // // // Step 4: Construct email analysis prompt
                    // // progress.report({ increment: 10, message: 'Preparing analysis prompt...' });
                    // // this.sidebarProvider.updateProgress('Step 4/8', 45, 'Preparing analysis prompt...');
                    
                    // // const settings = this.settingsManager.getSettings();
                    // // const analysisPrompt = PromptTemplates.buildEmailAnalysisPrompt(
                    // //     emails,
                    // //     userProfile,
                    // //     settings
                    // // );
                    
                    // // if (token.isCancellationRequested) { return; }

                    // // // Step 5: Call LLM for email analysis
                    // // progress.report({ increment: 10, message: 'Analyzing emails with AI...' });
                    // // this.sidebarProvider.updateProgress('Step 5/8', 55, 'Analyzing emails with AI (this may take a few minutes)...');
                    
                    // // const analysisResponse = await this.llmService.analyzeEmails(
                    // //     analysisPrompt,
                    // //     token
                    // // );
                    
                    // if (token.isCancellationRequested) { return; }

                    // // Parse the analysis response
                    // const parsedAnalysis = this.llmService.parseAnalysisResponse(analysisResponse);
                    // let emailAnalyses: EmailAnalysisResult[] = [];
                    
                    // if (parsedAnalysis && parsedAnalysis.emailAnalyses) {
                    //     emailAnalyses = parsedAnalysis.emailAnalyses;
                    // } else {
                    //     // Fallback: create basic analysis
                    //     emailAnalyses = this.createFallbackAnalysis(emails);
                    // }

                    // // Update sidebar with analyzed emails
                    // this.sidebarProvider.showEmails(emails, emailAnalyses);

                    // // Step 6: Construct insights view prompt
                    // progress.report({ increment: 15, message: 'Preparing insights summary...' });
                    // this.sidebarProvider.updateProgress('Step 6/8', 75, 'Preparing insights summary...');
                    
                    // const insightsPrompt = PromptTemplates.buildInsightsViewPrompt(
                    //     analysisResponse,
                    //     emails.length,
                    //     userProfile
                    // );
                    
                    // if (token.isCancellationRequested) { return; }

                    // // Step 7: Call LLM for insights summary
                    // progress.report({ increment: 10, message: 'Generating insights summary...' });
                    // this.sidebarProvider.updateProgress('Step 7/8', 85, 'Generating insights summary...');
                    
                    // const insightsSummary = await this.llmService.generateInsightsSummary(
                    //     insightsPrompt,
                    //     token
                    // );
                    
                    // if (token.isCancellationRequested) { return; }

                    // // Step 8: Display insights
                    // progress.report({ increment: 10, message: 'Displaying insights...' });
                    // this.sidebarProvider.updateProgress('Step 8/8', 95, 'Displaying insights...');
                    
                    // await this.displayInsights(insightsSummary);

                    // progress.report({ increment: 5, message: 'Complete!' });
                    // vscode.window.showInformationMessage(
                    //     `Successfully analyzed ${emails.length} emails!`
                    // );
                }
            );
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            vscode.window.showErrorMessage(`Analysis failed: ${errorMessage}`);
            this.sidebarProvider.showError(errorMessage);
        } finally {
            this.cancellationTokenSource?.dispose();
            this.cancellationTokenSource = undefined;
        }
    }

    /**
     * Step 1: Get extended user profile
     */
    private async getUserProfile(): Promise<ExtendedUserProfile> {
        try {
            return await this.outlookService.getExtendedUserProfile();
        } catch (error) {
            throw new Error(`Failed to get user profile: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    /**
     * Step 3: Retrieve emails based on launch options
     */
    private async retrieveEmails(
        options: LaunchOptions,
        progressCallback?: (retrieved: number, total: number) => void
    ): Promise<Email[]> {
        const { startDate, endDate } = this.calculateDateRange(options);

        try {
            return await this.outlookService.retrieveEmails(
                options.folderId,
                startDate,
                endDate,
                options.maxEmailCount,
                progressCallback
            );
        } catch (error) {
            throw new Error(`Failed to retrieve emails: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    /**
     * Calculate date range based on time range option
     */
    private calculateDateRange(options: LaunchOptions): { startDate: Date; endDate: Date } {
        const endDate = new Date();
        let startDate = new Date();

        switch (options.timeRange) {
            case TimeRangeOption.Last7Days:
                startDate.setDate(endDate.getDate() - 7);
                break;
            case TimeRangeOption.Last30Days:
                startDate.setDate(endDate.getDate() - 30);
                break;
            case TimeRangeOption.Last90Days:
                startDate.setDate(endDate.getDate() - 90);
                break;
            case TimeRangeOption.Custom:
                if (options.customStartDate && options.customEndDate) {
                    startDate = new Date(options.customStartDate);
                    endDate.setTime(new Date(options.customEndDate).getTime());
                    endDate.setHours(23, 59, 59, 999);
                }
                break;
        }

        return { startDate, endDate };
    }

    /**
     * Create fallback analysis when LLM response can't be parsed
     */
    private createFallbackAnalysis(emails: Email[]): EmailAnalysisResult[] {
        return emails.map(email => {
            // Simple heuristic-based analysis
            let priority: 'high' | 'medium' | 'low' = 'low';
            const subject = email.subject.toLowerCase();
            const body = (email.bodyPreview || '').toLowerCase();

            if (
                subject.includes('urgent') ||
                subject.includes('important') ||
                subject.includes('asap') ||
                body.includes('urgent') ||
                body.includes('deadline')
            ) {
                priority = 'high';
            } else if (
                subject.includes('meeting') ||
                subject.includes('action') ||
                subject.includes('review') ||
                body.includes('please') ||
                body.includes('need')
            ) {
                priority = 'medium';
            }

            return {
                emailId: email.id,
                priority,
                category: 'General',
                actionItems: [],
                summary: email.bodyPreview.substring(0, 100),
                reasoning: 'Fallback analysis (heuristic-based)'
            };
        });
    }

    /**
     * Step 8: Display insights in a new editor
     */
    private async displayInsights(insights: string): Promise<void> {
        const doc = await vscode.workspace.openTextDocument({
            content: insights,
            language: 'markdown'
        });

        await vscode.window.showTextDocument(doc, {
            preview: false,
            viewColumn: vscode.ViewColumn.One
        });
    }

    /**
     * Cancel ongoing analysis
     */
    public cancelAnalysis(): void {
        if (this.cancellationTokenSource) {
            this.cancellationTokenSource.cancel();
        }
    }
}
