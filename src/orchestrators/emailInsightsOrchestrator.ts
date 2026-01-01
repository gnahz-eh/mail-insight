import * as vscode from 'vscode';
import { OutlookService } from '../services/outlookService';
import { LLMService } from '../services/llmService';
import { SettingsManager } from '../services/settingsManager';
import { HistoryManager } from '../services/historyManager';
import { PromptTemplates } from '../templates/promptTemplates';
import { SidebarViewProvider } from '../providers/sidebarViewProvider';
import { DashboardViewProvider } from '../providers/DashboardViewProvider';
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
    private dashboardProvider: DashboardViewProvider;
    private cancellationTokenSource?: vscode.CancellationTokenSource;

    constructor(
        outlookService: OutlookService,
        llmService: LLMService,
        settingsManager: SettingsManager,
        sidebarProvider: SidebarViewProvider,
        dashboardProvider: DashboardViewProvider
    ) {
        this.outlookService = outlookService;
        this.llmService = llmService;
        this.settingsManager = settingsManager;
        this.sidebarProvider = sidebarProvider;
        this.dashboardProvider = dashboardProvider;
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

                    const maxStep = options.stepsToExecute || 8;
                    const incrementPerStep = 100 / maxStep;

                    // Step 1: Get user profile
                    progress.report({ increment: 0, message: 'Fetching user profile...' });
                    
                    const userProfile = await this.getUserProfile();
                    if (token.isCancellationRequested) { return; }

                    if (maxStep === 1) {
                        progress.report({ increment: 100, message: 'Complete!' });
                        vscode.window.showInformationMessage('Step 1 complete: User profile fetched');
                        this.sidebarProvider.showWelcome();
                        return;
                    }

                    // Step 2: List mail folders (already done, but we log it)
                    progress.report({ increment: incrementPerStep, message: 'Validating mail folders...' });
                    
                    // Folder already selected in options
                    if (token.isCancellationRequested) { return; }

                    if (maxStep === 2) {
                        progress.report({ increment: 100, message: 'Complete!' });
                        vscode.window.showInformationMessage('Step 2 complete: Mail folders validated');
                        this.sidebarProvider.showWelcome();
                        return;
                    }

                    // Step 3: Retrieve emails
                    progress.report({ increment: incrementPerStep * 2, message: 'Retrieving emails...' });
                    
                    const emails = await this.retrieveEmails(options, (retrieved, total) => {
                        progress.report({ 
                            message: `Retrieving emails... (${retrieved}/${total})` 
                        });
                    });
                    
                    // CRITICAL: Assign simple sequential internal IDs (1, 2, 3...) to each email
                    // This makes it much easier for LLM to track emails without errors
                    emails.forEach((email, index) => {
                        email.internalId = index + 1; // Start from 1, not 0, for better human readability
                    });
                    
                    if (token.isCancellationRequested) { return; }

                    if (emails.length === 0) {
                        vscode.window.showInformationMessage('No emails found in the selected time range.');
                        this.sidebarProvider.showWelcome();
                        return;
                    }

                    // Show emails in sidebar (without analysis initially)
                    this.sidebarProvider.showEmails(emails);

                    if (maxStep === 3) {
                        progress.report({ increment: 100, message: 'Complete!' });
                        vscode.window.showInformationMessage(`Step 3 complete: Retrieved ${emails.length} emails`);
                        return;
                    }

                    // Step 4: Construct email analysis prompt
                    progress.report({ increment: incrementPerStep * 3, message: 'Preparing analysis prompt...' });
                    
                    if (token.isCancellationRequested) { return; }
                    
                    const settings = this.settingsManager.getSettings();
                    const analysisPrompt = PromptTemplates.buildEmailAnalysisPrompt(
                        emails,
                        userProfile,
                        settings
                    );
                    
                    if (token.isCancellationRequested) { return; }

                    if (maxStep === 4) {
                        progress.report({ increment: 100, message: 'Complete!' });
                        vscode.window.showInformationMessage('Step 4 complete: Analysis prompt prepared');
                        return;
                    }

                    // Step 5: Call LLM for email analysis
                    progress.report({ increment: incrementPerStep * 4, message: 'Analyzing emails with AI (this may take a few minutes)...' });
                    
                    let analysisResponse: string;
                    let emailAnalyses: EmailAnalysisResult[] = [];
                    let parsedAnalysis: any = null;
                    
                    try {
                        analysisResponse = await this.llmService.analyzeEmails(
                            analysisPrompt,
                            token
                        );
                        
                        if (token.isCancellationRequested) { return; }
                        
                        // Parse the analysis response
                        parsedAnalysis = this.llmService.parseAnalysisResponse(analysisResponse);
                        
                        if (parsedAnalysis && parsedAnalysis.emailAnalyses) {
                            emailAnalyses = parsedAnalysis.emailAnalyses;
                            
                            // CRITICAL: Map internal IDs back to complex Outlook IDs
                            // LLM uses simple IDs (1, 2, 3), we need to restore complex IDs for system operations
                            emailAnalyses.forEach(analysis => {
                                if (analysis.internalId) {
                                    // Find the email with this internal ID
                                    const email = emails.find(e => e.internalId === analysis.internalId);
                                    if (email) {
                                        analysis.emailId = email.id; // Restore complex Outlook ID
                                    } else {
                                        console.warn(`Warning: Could not find email with internalId ${analysis.internalId}`);
                                    }
                                }
                            });
                            
                            // Extract and set subject groups if available
                            if (parsedAnalysis.subjectGroups && parsedAnalysis.subjectGroups.length > 0) {
                                this.sidebarProvider.setSubjectGroups(parsedAnalysis.subjectGroups);
                            }
                        } else {
                            // Fallback: create basic analysis
                            emailAnalyses = this.createFallbackAnalysis(emails);
                        }
                    } catch (error) {
                        if (token.isCancellationRequested) { return; }
                        
                        // If LLM fails, use fallback analysis
                        console.error('LLM analysis failed, using fallback:', error);
                        vscode.window.showWarningMessage('AI analysis failed, using basic analysis instead.');
                        emailAnalyses = this.createFallbackAnalysis(emails);
                        analysisResponse = 'Fallback analysis used due to AI service unavailability.';
                    }

                    // Update sidebar with analyzed emails (must be called AFTER setting subject groups)
                    this.sidebarProvider.showEmails(emails, emailAnalyses);

                    if (maxStep === 5) {
                        progress.report({ increment: 100, message: 'Complete!' });
                        vscode.window.showInformationMessage(`Step 5 complete: Analyzed ${emails.length} emails with AI`);
                        return;
                    }

                    // Step 6: Construct insights view prompt
                    progress.report({ increment: incrementPerStep * 5, message: 'Preparing insights summary...' });
                    
                    if (token.isCancellationRequested) { return; }
                    
                    const insightsPrompt = PromptTemplates.buildInsightsViewPrompt(
                        analysisResponse,
                        emails.length,
                        userProfile
                    );
                    
                    if (token.isCancellationRequested) { return; }

                    if (maxStep === 6) {
                        progress.report({ increment: 100, message: 'Complete!' });
                        vscode.window.showInformationMessage('Step 6 complete: Insights prompt prepared');
                        return;
                    }

                    // Step 7: Call LLM for insights summary
                    progress.report({ increment: incrementPerStep * 6, message: 'Generating insights summary...' });
                    
                    let insightsSummary: string = '';
                    let parsedInsights: any = null;
                    
                    try {
                        insightsSummary = await this.llmService.generateInsightsSummary(
                            insightsPrompt,
                            token
                        );
                        
                        if (token.isCancellationRequested) { return; }
                        
                        // Parse the LLM insights to extract structured data
                        parsedInsights = this.llmService.parseInsightsSummary(insightsSummary);
                        
                        // Debug logging to see what was extracted
                        console.log('Parsed insights from LLM:', {
                            hasKeys: Object.keys(parsedInsights),
                            totalEmails: parsedInsights.totalEmails,
                            hasSummaryFields: !!(parsedInsights.criticalCount || parsedInsights.minimalCount),
                            hasWorkloadAnalysis: !!parsedInsights.workloadAnalysis,
                            hasCommunicationPatterns: !!parsedInsights.communicationPatterns,
                            hasThreadAnalysis: !!parsedInsights.threadAnalysis,
                            hasKeyInsights: !!parsedInsights.keyInsights,
                            hasRecommendations: !!parsedInsights.recommendations,
                            hasProductivityMetrics: !!parsedInsights.productivityMetrics
                        });
                    } catch (error) {
                        if (token.isCancellationRequested) { return; }
                        
                        console.error('Insights generation failed:', error);
                        insightsSummary = 'Unable to generate AI insights at this time.';
                    }

                    if (maxStep === 7) {
                        progress.report({ increment: 100, message: 'Complete!' });
                        vscode.window.showInformationMessage('Step 7 complete: Insights summary generated');
                        return;
                    }

                    // Step 8: Create insights summary
                    progress.report({ increment: incrementPerStep * 7, message: 'Creating insights summary...' });
                    
                    // CRITICAL: Map internal IDs in parsed insights to complex Outlook IDs
                    if (parsedInsights) {
                        this.mapInternalIdsToOutlookIds(parsedInsights, emails);
                    }
                    
                    // Use LLM-generated insights if available, otherwise create basic summary
                    const insights = this.createInsightsSummary(emails, parsedInsights);
                    
                    // Debug logging
                    console.log('Created insights:', {
                        totalEmails: insights.totalEmails,
                        highPriority: insights.highPriority,
                        mediumPriority: insights.mediumPriority,
                        lowPriority: insights.lowPriority,
                        actionItemsCount: insights.actionItems.length,
                        hasInsightsText: !!insights.insights
                    });

                    // Save history if storage path is configured
                    const historyStoragePath = this.settingsManager.getHistoryStoragePath();
                    if (historyStoragePath && historyStoragePath.trim() !== '' && parsedAnalysis) {
                        try {
                            const historyManager = HistoryManager.getInstance();
                            const savedMetadata = await historyManager.saveHistory(
                                parsedAnalysis,
                                parsedInsights,
                                emails,
                                options,
                                historyStoragePath
                            );
                            if (savedMetadata) {
                                console.log('Insight history saved:', savedMetadata.id);
                            }
                        } catch (error) {
                            console.error('Failed to save insight history:', error);
                            // Don't fail the entire analysis if history saving fails
                        }
                    }

                    progress.report({ increment: 100, message: 'Complete!' });
                    vscode.window.showInformationMessage(
                        `Successfully completed all ${maxStep} steps and analyzed ${emails.length} emails!`
                    );

                    // Show dashboard (sidebar already shows email list from step #4, don't re-render)
                    this.dashboardProvider.show(insights, emails);
                    
                    // Clear currentEmailList state since analysis is now complete
                    // This ensures showLastInsight knows the analysis is no longer ongoing
                    this.sidebarProvider.clearCurrentEmailListState();
                }
            );
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            vscode.window.showErrorMessage(`Analysis failed: ${errorMessage}`);
            this.sidebarProvider.showError(errorMessage);
            
            // Clear ongoing state on error
            this.sidebarProvider.clearCurrentEmailListState();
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
            // Convert folderId to array if it's a single string
            const folderIds = Array.isArray(options.folderId) ? options.folderId : [options.folderId];
            
            // Twitter feed strategy: Fetch maxEmailCount from EACH folder
            const allEmails: Email[] = [];
            
            for (const folderId of folderIds) {
                const emails = await this.outlookService.retrieveEmails(
                    folderId,
                    startDate,
                    endDate,
                    options.maxEmailCount,
                    options.readFilter || 'both',
                    (retrieved, total) => {
                        if (progressCallback) {
                            progressCallback(allEmails.length + retrieved, options.maxEmailCount);
                        }
                    }
                );
                allEmails.push(...emails);
            }
            
            // Sort all emails by receivedDateTime descending
            allEmails.sort((a, b) => {
                const dateA = new Date(a.receivedDateTime).getTime();
                const dateB = new Date(b.receivedDateTime).getTime();
                return dateB - dateA;
            });
            
            // Take top maxEmailCount emails
            return allEmails.slice(0, options.maxEmailCount);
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

        // Debug logging
        console.log('calculateDateRange - options.timeRange:', options.timeRange);
        console.log('calculateDateRange - TimeRangeOption.Last1Day:', TimeRangeOption.Last1Day);
        console.log('calculateDateRange - comparison:', options.timeRange === TimeRangeOption.Last1Day);

        switch (options.timeRange) {
            case 'last1day': // Use string literal directly
            case TimeRangeOption.Last1Day:
                startDate.setDate(endDate.getDate() - 1);
                console.log('Last1Day case hit - startDate:', startDate, 'endDate:', endDate);
                break;
            case 'last7days':
            case TimeRangeOption.Last7Days:
                startDate.setDate(endDate.getDate() - 7);
                break;
            case 'last30days':
            case TimeRangeOption.Last30Days:
                startDate.setDate(endDate.getDate() - 30);
                break;
            case 'last90days':
            case TimeRangeOption.Last90Days:
                startDate.setDate(endDate.getDate() - 90);
                break;
            case 'custom':
            case TimeRangeOption.Custom:
                if (options.customStartDate && options.customEndDate) {
                    startDate = new Date(options.customStartDate);
                    endDate.setTime(new Date(options.customEndDate).getTime());
                    endDate.setHours(23, 59, 59, 999);
                }
                break;
            default:
                console.warn('Unknown time range option:', options.timeRange, 'defaulting to last 7 days');
                startDate.setDate(endDate.getDate() - 7);
        }

        return { startDate, endDate };
    }

    /**
     * Create fallback analysis when LLM response can't be parsed
     */
    private createFallbackAnalysis(emails: Email[]): EmailAnalysisResult[] {
        return emails.map(email => {
            // Simple heuristic-based analysis
            let priority: 'critical' | 'high' | 'medium' | 'low' | 'minimal' = 'medium';
            const subject = email.subject.toLowerCase();
            const body = (email.bodyPreview || '').toLowerCase();
            const categories: string[] = ['General']; // Default category

            if (
                subject.includes('critical') ||
                subject.includes('emergency')
            ) {
                priority = 'critical';
                categories.push('Action Required');
            } else if (
                subject.includes('urgent') ||
                subject.includes('important') ||
                subject.includes('asap') ||
                body.includes('urgent') ||
                body.includes('deadline')
            ) {
                priority = 'high';
                categories.push('Action Required');
            } else if (
                subject.includes('meeting') ||
                subject.includes('action') ||
                subject.includes('review') ||
                body.includes('please') ||
                body.includes('need')
            ) {
                priority = 'medium';
            } else if (
                subject.includes('fyi') ||
                subject.includes('info') ||
                body.includes('optional')
            ) {
                priority = 'minimal';
                categories.push('Information');
            } else {
                priority = 'low';
            }

            // Add additional category heuristics
            if (subject.includes('meeting') || subject.includes('invite')) {
                categories.push('Meeting');
            }
            if (subject.includes('incident') || subject.includes('outage')) {
                categories.push('Incident');
            }
            if (subject.includes('review') || subject.includes('approval')) {
                categories.push('Review');
            }

            return {
                emailId: email.id,
                priority,
                categories: categories.length > 1 ? categories : ['General'],
                actionItems: [],
                summary: email.bodyPreview.substring(0, 100),
                reasoning: 'Fallback analysis (heuristic-based)',
                // Optional fields with defaults
                subject: email.subject,
                sender: email.from.name || email.from.address,
                receivedDateTime: email.receivedDateTime
            };
        });
    }

    /**
     * Create insights summary for dashboard
     */
    private createInsightsSummary(emails: Email[], parsedLlmInsights?: any): EmailInsights {
        let highPriority = 0;
        let mediumPriority = 0;
        let lowPriority = 0;
        let actionItems: string[] = [];
        const categories = new Map<string, number>();

        // If LLM provided structured data, use it
        if (parsedLlmInsights) {
            highPriority = parsedLlmInsights.highPriority ?? 0;
            mediumPriority = parsedLlmInsights.mediumPriority ?? 0;
            lowPriority = parsedLlmInsights.lowPriority ?? 0;
            actionItems = parsedLlmInsights.actionItems || [];
            
            // If LLM didn't provide counts, calculate from emails
            if (!parsedLlmInsights.highPriority && !parsedLlmInsights.mediumPriority && !parsedLlmInsights.lowPriority) {
                const counts = this.calculatePriorityCounts(emails);
                highPriority = counts.high;
                mediumPriority = counts.medium;
                lowPriority = counts.low;
                actionItems = counts.actionItems;
            }
        } else {
            // Fallback to heuristic-based categorization
            const counts = this.calculatePriorityCounts(emails);
            highPriority = counts.high;
            mediumPriority = counts.medium;
            lowPriority = counts.low;
            actionItems = counts.actionItems;
        }

        // Extract categories from email subjects
        emails.forEach(email => {
            const categoryMatches = email.subject.match(/\[(.*?)\]/g);
            if (categoryMatches) {
                categoryMatches.forEach(match => {
                    const category = match.replace(/[\[\]]/g, '');
                    categories.set(category, (categories.get(category) || 0) + 1);
                });
            }
        });

        // Use LLM-generated insights text if available, otherwise generate basic insights
        const insights = (parsedLlmInsights?.insights) || 
                        this.generateInsightsText(emails, highPriority, mediumPriority, lowPriority, categories);

        // Build comprehensive EmailInsights object with ALL LLM fields
        const emailInsights: EmailInsights = {
            totalEmails: parsedLlmInsights?.totalEmails ?? emails.length,
            highPriority,
            mediumPriority,
            lowPriority,
            categories,
            actionItems: actionItems.slice(0, 10),
            insights,
            timestamp: new Date().toISOString(),
            // Pass through ALL LLM-generated fields
            actionPlan: parsedLlmInsights?.actionPlan,
            categoryBreakdown: parsedLlmInsights?.categoryBreakdown
        };

        // Add all additional fields from LLM response (comprehensive data)
        if (parsedLlmInsights) {
            // Summary fields
            if (parsedLlmInsights.criticalCount !== undefined) emailInsights.criticalCount = parsedLlmInsights.criticalCount;
            if (parsedLlmInsights.minimalCount !== undefined) emailInsights.minimalCount = parsedLlmInsights.minimalCount;
            if (parsedLlmInsights.actionableCount !== undefined) emailInsights.actionableCount = parsedLlmInsights.actionableCount;
            if (parsedLlmInsights.informationalCount !== undefined) emailInsights.informationalCount = parsedLlmInsights.informationalCount;
            if (parsedLlmInsights.automatedCount !== undefined) emailInsights.automatedCount = parsedLlmInsights.automatedCount;
            if (parsedLlmInsights.humanCount !== undefined) emailInsights.humanCount = parsedLlmInsights.humanCount;
            if (parsedLlmInsights.avgPriorityScore !== undefined) emailInsights.avgPriorityScore = parsedLlmInsights.avgPriorityScore;
            if (parsedLlmInsights.timeWindowHours !== undefined) emailInsights.timeWindowHours = parsedLlmInsights.timeWindowHours;
            if (parsedLlmInsights.keyStatistics !== undefined) emailInsights.keyStatistics = parsedLlmInsights.keyStatistics;
            
            // Comprehensive analysis fields
            if (parsedLlmInsights.communicationPatterns) emailInsights.communicationPatterns = parsedLlmInsights.communicationPatterns;
            if (parsedLlmInsights.workloadAnalysis) emailInsights.workloadAnalysis = parsedLlmInsights.workloadAnalysis;
            if (parsedLlmInsights.keyInsights) emailInsights.keyInsights = parsedLlmInsights.keyInsights;
            if (parsedLlmInsights.recommendations) emailInsights.recommendations = parsedLlmInsights.recommendations;
            if (parsedLlmInsights.threadAnalysis) emailInsights.threadAnalysis = parsedLlmInsights.threadAnalysis;
            if (parsedLlmInsights.productivityMetrics) emailInsights.productivityMetrics = parsedLlmInsights.productivityMetrics;
            if (parsedLlmInsights.notableSenders) emailInsights.notableSenders = parsedLlmInsights.notableSenders;
        }

        return emailInsights;
    }

    /**
     * Helper method to calculate priority counts from emails
     */
    private calculatePriorityCounts(emails: Email[]): { 
        high: number; 
        medium: number; 
        low: number; 
        actionItems: string[];
    } {
        let high = 0;
        let medium = 0;
        let low = 0;
        const actionItems: string[] = [];

        emails.forEach(email => {
            const subject = email.subject.toLowerCase();
            const body = (email.bodyPreview || '').toLowerCase();

            // Categorize by priority
            if (
                subject.includes('urgent') ||
                subject.includes('important') ||
                subject.includes('action required') ||
                email.importance === 'high'
            ) {
                high++;
                actionItems.push(`Action needed: ${email.subject}`);
            } else if (
                subject.includes('meeting') ||
                subject.includes('review') ||
                subject.includes('follow-up')
            ) {
                medium++;
            } else {
                low++;
            }
        });

        return { high, medium, low, actionItems };
    }

    /**
     * Generate insights text
     */
    private generateInsightsText(
        emails: Email[],
        high: number,
        medium: number,
        low: number,
        categories: Map<string, number>
    ): string {
        const insights: string[] = [];

        // Priority distribution insight
        const highPercent = ((high / emails.length) * 100).toFixed(0);
        if (high > 0) {
            insights.push(`${highPercent}% of emails are high priority - consider tackling these first.`);
        }

        // Sender analysis
        const senderCounts = new Map<string, number>();
        emails.forEach(email => {
            const sender = email.from.name || email.from.address;
            senderCounts.set(sender, (senderCounts.get(sender) || 0) + 1);
        });
        const topSender = Array.from(senderCounts.entries()).sort((a, b) => b[1] - a[1])[0];
        if (topSender && topSender[1] > 3) {
            insights.push(`${topSender[0]} is your most frequent correspondent (${topSender[1]} emails).`);
        }

        // Category insights
        if (categories.size > 0) {
            const topCategory = Array.from(categories.entries()).sort((a, b) => b[1] - a[1])[0];
            insights.push(`Most common topic: ${topCategory[0]} (${topCategory[1]} emails).`);
        }

        // Time-based insights
        const recentEmails = emails.filter(e => {
            const emailDate = new Date(e.receivedDateTime);
            const dayAgo = new Date();
            dayAgo.setHours(dayAgo.getHours() - 24);
            return emailDate > dayAgo;
        });
        if (recentEmails.length > 0) {
            insights.push(`${recentEmails.length} emails received in the last 24 hours.`);
        }

        return insights.join(' ') || 'No specific patterns detected in this email batch.';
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
     * Check if analysis is currently running
     */
    public isAnalysisRunning(): boolean {
        return this.cancellationTokenSource !== undefined;
    }

    /**
     * Cancel ongoing analysis
     */
    public cancelAnalysis(): void {
        if (this.cancellationTokenSource) {
            this.cancellationTokenSource.cancel();
        }
    }

    /**
     * Map internal IDs (1, 2, 3...) back to complex Outlook IDs in insights response
     * This is CRITICAL for filtering to work correctly
     */
    private mapInternalIdsToOutlookIds(parsedInsights: any, emails: Email[]): void {
        if (!parsedInsights) return;

        // Helper function to map a single item
        const mapItem = (item: any) => {
            if (item && typeof item === 'object') {
                // If item has internalId, map it to emailId
                if (item.internalId !== undefined) {
                    const email = emails.find(e => e.internalId === item.internalId);
                    if (email) {
                        item.emailId = email.id;
                    } else {
                        console.warn(`Warning: Could not find email with internalId ${item.internalId}`);
                    }
                }
                // Also handle if LLM returned 'id' instead of 'internalId'
                if (item.id !== undefined && typeof item.id === 'number') {
                    const email = emails.find(e => e.internalId === item.id);
                    if (email) {
                        item.emailId = email.id;
                    }
                }
            }
        };

        // Map action plan items
        if (parsedInsights.actionPlan) {
            const ap = parsedInsights.actionPlan;
            if (ap.immediate) ap.immediate.forEach(mapItem);
            if (ap.shortTerm) ap.shortTerm.forEach(mapItem);
            if (ap.longTerm) ap.longTerm.forEach(mapItem);
            if (ap.noAction) ap.noAction.forEach(mapItem);
        }

        // Map category breakdown items
        if (parsedInsights.categoryBreakdown) {
            Object.values(parsedInsights.categoryBreakdown).forEach((items: any) => {
                if (Array.isArray(items)) {
                    items.forEach(mapItem);
                }
            });
        }

        // Map any other fields that might have email references
        if (parsedInsights.notableSenders) {
            parsedInsights.notableSenders.forEach((sender: any) => {
                if (sender.emailIds) {
                    // Map array of internal IDs to complex IDs
                    sender.emailIds = sender.emailIds.map((internalId: number) => {
                        const email = emails.find(e => e.internalId === internalId);
                        return email ? email.id : null;
                    }).filter((id: any) => id !== null);
                }
            });
        }
    }
}
