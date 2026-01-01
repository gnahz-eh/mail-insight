import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { 
    InsightHistoryMetadata, 
    InsightHistoryData, 
    AnalysisResponse, 
    Email,
    LaunchOptions,
    TimeRangeOption
} from '../types';

export class HistoryManager {
    private static instance: HistoryManager;
    private context: vscode.ExtensionContext;

    private constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    public static getInstance(context?: vscode.ExtensionContext): HistoryManager {
        if (!HistoryManager.instance && context) {
            HistoryManager.instance = new HistoryManager(context);
        }
        return HistoryManager.instance;
    }

    /**
     * Save insight history to local storage
     */
    public async saveHistory(
        analysisResponse: AnalysisResponse,
        insightsSummary: any,
        emails: Email[],
        launchOptions: LaunchOptions,
        storagePath: string
    ): Promise<InsightHistoryMetadata | null> {
        try {
            // Validate storage path
            if (!storagePath || storagePath.trim() === '') {
                console.warn('History storage path not configured');
                return null;
            }

            // Ensure directory exists
            if (!fs.existsSync(storagePath)) {
                fs.mkdirSync(storagePath, { recursive: true });
            }

            // Generate unique ID and timestamp
            const now = new Date();
            const id = this.generateId(now);
            const timestamp = now.toISOString();
            const displayName = this.formatDisplayName(now);

            // Create folder for this history entry
            const historyFolder = path.join(storagePath, id);
            if (!fs.existsSync(historyFolder)) {
                fs.mkdirSync(historyFolder, { recursive: true });
            }

            // Prepare file paths
            const analysisFilePath = path.join(historyFolder, 'analysis.json');
            const insightsFilePath = path.join(historyFolder, 'insights.json');
            const metadataFilePath = path.join(historyFolder, 'metadata.json');

            // Prepare metadata
            const timeRange = this.formatTimeRange(launchOptions);
            const metadata: InsightHistoryMetadata = {
                id,
                timestamp,
                displayName,
                emailCount: emails.length,
                folderName: launchOptions.folderName,
                timeRange,
                analysisFilePath,
                insightsFilePath
            };

            // Save files
            fs.writeFileSync(analysisFilePath, JSON.stringify(analysisResponse, null, 2), 'utf-8');
            fs.writeFileSync(insightsFilePath, JSON.stringify(insightsSummary, null, 2), 'utf-8');
            fs.writeFileSync(metadataFilePath, JSON.stringify(metadata, null, 2), 'utf-8');

            // Also save emails for restoration
            const emailsFilePath = path.join(historyFolder, 'emails.json');
            fs.writeFileSync(emailsFilePath, JSON.stringify(emails, null, 2), 'utf-8');

            console.log(`History saved successfully: ${id}`);
            return metadata;
        } catch (error) {
            console.error('Failed to save history:', error);
            vscode.window.showErrorMessage(`Failed to save insight history: ${error instanceof Error ? error.message : String(error)}`);
            return null;
        }
    }

    /**
     * Load history list from storage path
     */
    public async loadHistoryList(storagePath: string): Promise<InsightHistoryMetadata[]> {
        try {
            if (!storagePath || storagePath.trim() === '') {
                return [];
            }

            if (!fs.existsSync(storagePath)) {
                return [];
            }

            const historyList: InsightHistoryMetadata[] = [];
            const entries = fs.readdirSync(storagePath, { withFileTypes: true });

            for (const entry of entries) {
                if (entry.isDirectory()) {
                    const metadataPath = path.join(storagePath, entry.name, 'metadata.json');
                    if (fs.existsSync(metadataPath)) {
                        try {
                            const metadataContent = fs.readFileSync(metadataPath, 'utf-8');
                            const metadata: InsightHistoryMetadata = JSON.parse(metadataContent);
                            historyList.push(metadata);
                        } catch (error) {
                            console.warn(`Failed to read metadata for ${entry.name}:`, error);
                        }
                    }
                }
            }

            // Sort by timestamp (newest first)
            historyList.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

            return historyList;
        } catch (error) {
            console.error('Failed to load history list:', error);
            return [];
        }
    }

    /**
     * Load specific history data by ID
     */
    public async loadHistoryData(storagePath: string, historyId: string): Promise<InsightHistoryData | null> {
        try {
            const historyFolder = path.join(storagePath, historyId);
            if (!fs.existsSync(historyFolder)) {
                throw new Error(`History folder not found: ${historyId}`);
            }

            // Load files
            const metadataPath = path.join(historyFolder, 'metadata.json');
            const analysisPath = path.join(historyFolder, 'analysis.json');
            const insightsPath = path.join(historyFolder, 'insights.json');
            const emailsPath = path.join(historyFolder, 'emails.json');

            if (!fs.existsSync(metadataPath) || !fs.existsSync(analysisPath) || !fs.existsSync(insightsPath)) {
                throw new Error(`History files incomplete for: ${historyId}`);
            }

            const metadata: InsightHistoryMetadata = JSON.parse(fs.readFileSync(metadataPath, 'utf-8'));
            const analysisResponse: AnalysisResponse = JSON.parse(fs.readFileSync(analysisPath, 'utf-8'));
            const insightsSummary: any = JSON.parse(fs.readFileSync(insightsPath, 'utf-8'));

            // Load emails if available
            let emails: Email[] = [];
            if (fs.existsSync(emailsPath)) {
                emails = JSON.parse(fs.readFileSync(emailsPath, 'utf-8'));
            }

            return {
                metadata,
                analysisResponse,
                insightsSummary,
                emails
            };
        } catch (error) {
            console.error(`Failed to load history data for ${historyId}:`, error);
            vscode.window.showErrorMessage(`Failed to load history: ${error instanceof Error ? error.message : String(error)}`);
            return null;
        }
    }

    /**
     * Delete specific history entry
     */
    public async deleteHistory(storagePath: string, historyId: string): Promise<boolean> {
        try {
            const historyFolder = path.join(storagePath, historyId);
            if (!fs.existsSync(historyFolder)) {
                return false;
            }

            // Delete all files in the folder
            const files = fs.readdirSync(historyFolder);
            for (const file of files) {
                fs.unlinkSync(path.join(historyFolder, file));
            }

            // Delete the folder itself
            fs.rmdirSync(historyFolder);

            console.log(`History deleted successfully: ${historyId}`);
            return true;
        } catch (error) {
            console.error(`Failed to delete history ${historyId}:`, error);
            vscode.window.showErrorMessage(`Failed to delete history: ${error instanceof Error ? error.message : String(error)}`);
            return false;
        }
    }

    /**
     * Delete all history entries
     */
    public async deleteAllHistory(storagePath: string): Promise<boolean> {
        try {
            if (!storagePath || !fs.existsSync(storagePath)) {
                return false;
            }

            // Get all history folders
            const items = fs.readdirSync(storagePath, { withFileTypes: true });
            const historyFolders = items.filter(item => item.isDirectory()).map(item => item.name);

            if (historyFolders.length === 0) {
                return true; // No history to delete
            }

            // Delete each history folder
            for (const folderName of historyFolders) {
                const historyFolder = path.join(storagePath, folderName);
                try {
                    // Delete all files in the folder
                    const files = fs.readdirSync(historyFolder);
                    for (const file of files) {
                        fs.unlinkSync(path.join(historyFolder, file));
                    }

                    // Delete the folder itself
                    fs.rmdirSync(historyFolder);
                } catch (folderError) {
                    console.error(`Failed to delete history folder ${folderName}:`, folderError);
                    // Continue with other folders even if one fails
                }
            }

            console.log(`All history deleted successfully. Deleted ${historyFolders.length} entries.`);
            return true;
        } catch (error) {
            console.error('Failed to delete all history:', error);
            vscode.window.showErrorMessage(`Failed to delete all history: ${error instanceof Error ? error.message : String(error)}`);
            return false;
        }
    }

    /**
     * Generate unique ID based on timestamp
     */
    private generateId(date: Date): string {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        
        return `${year}${month}${day}_${hours}${minutes}${seconds}`;
    }

    /**
     * Format display name for history entry
     */
    private formatDisplayName(date: Date): string {
        const options: Intl.DateTimeFormatOptions = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        };
        return date.toLocaleString('en-US', options);
    }

    /**
     * Format time range for metadata
     */
    private formatTimeRange(options: LaunchOptions): string {
        switch (options.timeRange) {
            case TimeRangeOption.Last1Day:
                return 'Last 1 Day';
            case TimeRangeOption.Last7Days:
                return 'Last 7 Days';
            case TimeRangeOption.Last30Days:
                return 'Last 30 Days';
            case TimeRangeOption.Last90Days:
                return 'Last 90 Days';
            case TimeRangeOption.Custom:
                if (options.customStartDate && options.customEndDate) {
                    const start = new Date(options.customStartDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                    const end = new Date(options.customEndDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                    return `${start} - ${end}`;
                }
                return 'Custom Range';
            default:
                return 'Unknown';
        }
    }

    /**
     * Validate storage path
     */
    public validateStoragePath(storagePath: string): { valid: boolean; error?: string } {
        if (!storagePath || storagePath.trim() === '') {
            return { valid: false, error: 'Storage path cannot be empty' };
        }

        try {
            // Check if path is absolute
            if (!path.isAbsolute(storagePath)) {
                return { valid: false, error: 'Storage path must be an absolute path' };
            }

            // Try to create directory if it doesn't exist
            if (!fs.existsSync(storagePath)) {
                fs.mkdirSync(storagePath, { recursive: true });
            }

            // Check write permissions
            const testFile = path.join(storagePath, '.test');
            fs.writeFileSync(testFile, 'test', 'utf-8');
            fs.unlinkSync(testFile);

            return { valid: true };
        } catch (error) {
            return { 
                valid: false, 
                error: `Invalid path or no write permission: ${error instanceof Error ? error.message : String(error)}` 
            };
        }
    }
}
