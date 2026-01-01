import * as vscode from 'vscode';

// Email related types
export interface Email {
    id: string; // Complex Outlook ID (e.g., "AAMkADZhNGV...")
    internalId?: number; // Simple sequential ID (1, 2, 3...) assigned in step 3, used for LLM processing
    subject: string;
    from: {
        name: string;
        address: string;
    };
    recipients: {
        name: string;
        address: string;
    }[];
    receivedDateTime: string;
    bodyPreview: string;
    body: string;
    bodyContentType?: 'text' | 'html';
    hasAttachments?: boolean;
    importance?: string;
    isRead?: boolean;
}

// User profile types
export interface UserProfile {
    id: string;
    displayName: string;
    mail: string;
    userPrincipalName: string;
    jobTitle?: string;
    department?: string;
    officeLocation?: string;
}

export interface ManagerProfile extends UserProfile {
    managerOf?: UserProfile[];
}

export interface ExtendedUserProfile extends UserProfile {
    manager?: ManagerProfile;
    peers?: UserProfile[];
    directReports?: UserProfile[];
}

// Mail folder types
export interface MailFolder {
    id: string;
    displayName: string;
    parentFolderId?: string;
    childFolderCount?: number;
    unreadItemCount?: number;
    totalItemCount?: number;
}

// Priority hint types
export interface PriorityHint {
    id: string;
    name: string;
    priority: number; // 1-5
}

// Settings types
export interface MailInsightsSettings {
    accessToken?: string;
    importantFreeText: string;
    importantHints: PriorityHint[];
    notImportantHints: PriorityHint[];
    historyStoragePath?: string; // Local path to store insight history
}

// Launch options types
export interface LaunchOptions {
    timeRange: TimeRangeOption;
    customStartDate?: string;
    customEndDate?: string;
    folderId: string | string[]; // Support single or multiple folders
    folderName: string | string[]; // Support single or multiple folder names
    maxEmailCount: number;
    stepsToExecute: number; // Number of steps to execute (1-8)
    readFilter?: 'read' | 'unread' | 'both'; // Filter by read status
}

export enum TimeRangeOption {
    Last1Day = 'last1day',
    Last7Days = 'last7days',
    Last30Days = 'last30days',
    Last90Days = 'last90days',
    Custom = 'custom'
}

// Email analysis types
export interface EmailAnalysisResult {
    emailId: string; // Complex Outlook ID - kept for backward compatibility and final mapping
    internalId?: number; // Simple ID (1, 2, 3...) used for LLM processing and filtering
    subject?: string;
    sender?: string;
    receivedDateTime?: string;
    contentSafety?: number;
    legitimacy?: string;
    recipientRole?: string;
    totalRecipients?: number;
    senderRelationship?: string;
    threadParticipation?: string;
    personalMentions?: string;
    actionLanguage?: string;
    urgencyIndicators?: string;
    authorityLevel?: string;
    historicalContext?: string;
    priorityScore?: number;
    priority: 'critical' | 'high' | 'medium' | 'low' | 'minimal';
    categories: string[]; // Changed from category (single string) to categories (array)
    actionItems: string[];
    summary: string;
    reasoning: string;
    groupId?: string;
}

export interface AnalysisResponse {
    emailAnalyses: EmailAnalysisResult[];
    subjectGroups: SubjectGroup[];
    overallInsights: string;
}

export interface SubjectGroup {
    groupId: string;
    groupTitle: string;
    subjects: string[];
}

// Insights types
export interface EmailInsights {
    totalEmails: number;
    highPriority: number;
    mediumPriority: number;
    lowPriority: number;
    categories: Map<string, number>;
    actionItems: string[];
    insights: string;
    timestamp: string;
    
    // Optional comprehensive fields from LLM
    criticalCount?: number;
    minimalCount?: number;
    actionableCount?: number;
    informationalCount?: number;
    automatedCount?: number;
    humanCount?: number;
    avgPriorityScore?: number;
    timeWindowHours?: number;
    keyStatistics?: string;
    
    actionPlan?: {
        immediate?: Array<{
            title: string;
            emailId?: string;
            priority?: string;
            estimatedMinutes?: number;
            deadline?: string;
            sender?: string;
            category?: string;
        }>;
        shortTerm?: Array<{
            title: string;
            emailId?: string;
            priority?: string;
            estimatedMinutes?: number;
            deadline?: string;
            sender?: string;
            category?: string;
        }>;
        longTerm?: Array<{
            title: string;
            emailId?: string;
            priority?: string;
            estimatedMinutes?: number;
            deadline?: string;
            sender?: string;
            category?: string;
        }>;
        noAction?: Array<{
            title: string;
            emailId?: string;
            priority?: string;
            sender?: string;
            category?: string;
            reason?: string;
        }>;
    };
    
    categoryBreakdown?: Record<string, Array<{
        title: string;
        emailId: string;
        priority?: string;
        sender?: string;
        timestamp?: string;
    }>>;
    
    communicationPatterns?: {
        topSenders?: Array<{
            name: string;
            emailCount: number;
            avgPriority: string;
            type: string;
            actionableRatio: number;
            insight?: string;
        }>;
        communicationVolume?: {
            automated: number;
            human: number;
            executiveLevel?: number;
            externalStakeholders?: number;
        };
        responseRequired?: {
            urgent?: number;
            sameDay?: number;
            thisWeek?: number;
            noResponse?: number;
        };
    };
    
    workloadAnalysis?: {
        totalEstimatedMinutes?: number;
        urgentTasksMinutes?: number;
        routineTasksMinutes?: number;
        readingTimeMinutes?: number;
        complexity?: string;
        focusAreas?: string[];
        peakActivity?: string;
        workloadTrend?: string;
    };
    
    keyInsights?: string[];
    
    recommendations?: Array<{
        type: string;
        title: string;
        description: string;
        impact: string;
        effort: string;
    }>;
    
    threadAnalysis?: {
        activeThreads?: number;
        mostActiveThread?: string;
        requiresFollowup?: Array<{
            thread: string;
            emailCount: number;
            status: string;
            lastUpdate: string;
        }>;
    };
    
    productivityMetrics?: {
        signalToNoiseRatio?: number;
        actionableDensity?: string;
        automationOpportunity?: string;
        prioritizationQuality?: string;
        interruptionScore?: string;
        focusRecommendation?: string;
    };
    
    notableSenders?: Array<{
        name: string;
        emailCount: number;
        priority: string;
        relationship?: string;
        actionRequired?: boolean;
        trend?: string;
        context?: string;
    }>;
}

// Progress update types
export interface ProgressUpdate {
    step: string;
    progress: number;
    message: string;
}

// Webview message types
export interface WebviewMessage {
    command: string;
    data?: any;
}

// State management
export interface ExtensionState {
    settings: MailInsightsSettings;
    launchOptions?: LaunchOptions;
    lastAnalysis?: {
        emails: Email[];
        analyses: EmailAnalysisResult[];
        insights: EmailInsights;
        userProfile: ExtendedUserProfile;
    };
    mailFolders?: MailFolder[];
}

// History types
export interface InsightHistoryMetadata {
    id: string; // Unique identifier (timestamp-based)
    timestamp: string; // ISO 8601 format
    displayName: string; // User-friendly name (e.g., "Dec 31, 2025 2:30 PM")
    emailCount: number;
    folderName: string | string[];
    timeRange: string; // e.g., "Last 7 Days" or "Dec 1 - Dec 31"
    analysisFilePath: string; // Path to analysis.json
    insightsFilePath: string; // Path to insights.json
}

export interface InsightHistoryData {
    metadata: InsightHistoryMetadata;
    analysisResponse: AnalysisResponse; // From llmService.analyzeEmails
    insightsSummary: any; // From llmService.generateInsightsSummary (parsed)
    emails: Email[]; // Original email data for restoration
}

