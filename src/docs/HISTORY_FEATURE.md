# Insight History Feature

## Overview

The Insight History feature allows users to save and revisit past email analysis insights. Each time an analysis is completed, the system can automatically save two critical JSON files (analysis results and insights summary) to a local storage path configured by the user.

## Feature Components

### 1. **History Storage Path Configuration**

Users can configure a local folder path in the settings to store insight history.

**Location**: Sidebar Settings Page
- New field: "History Storage Path (Optional)"
- Example path: `C:\Users\YourName\Documents\MailInsights`
- If left empty, history saving is disabled

**Implementation Files**:
- `src/types/index.ts` - Added `historyStoragePath` to `MailInsightsSettings`
- `src/services/settingsManager.ts` - Added methods:
  - `updateHistoryStoragePath(path: string)`
  - `getHistoryStoragePath()`
- `src/providers/sidebarViewProvider.ts` - Added UI input field and form handling

### 2. **Automatic History Saving**

When an insight analysis completes successfully, the system automatically saves:
- **analysis.json** - Contains the raw analysis response from `llmService.analyzeEmails()` including email priorities, categories, action items, and reasoning
- **insights.json** - Contains the parsed insights summary from `llmService.generateInsightsSummary()` including dashboard data like workload analysis, communication patterns, and recommendations
- **emails.json** - Contains the original email data for restoration
- **metadata.json** - Contains display information like timestamp, email count, folder names, and time range

**Storage Structure**:
```
{historyStoragePath}/
  ├── 20251231_143025/          # Folder named by timestamp (YYYYMMDD_HHMMSS)
  │   ├── analysis.json         # Analysis response
  │   ├── insights.json         # Insights summary
  │   ├── emails.json           # Original emails
  │   └── metadata.json         # Display metadata
  ├── 20251230_101520/
  │   ├── analysis.json
  │   ├── insights.json
  │   ├── emails.json
  │   └── metadata.json
  └── ...
```

**Implementation Files**:
- `src/services/historyManager.ts` - New service with methods:
  - `saveHistory()` - Saves complete insight data
  - `loadHistoryList()` - Loads all available history metadata
  - `loadHistoryData()` - Loads specific history data by ID
  - `deleteHistory()` - Deletes a history entry
  - `validateStoragePath()` - Validates the storage path
- `src/orchestrators/emailInsightsOrchestrator.ts` - Added history saving after Step 8 completes

### 3. **History View UI**

A new "View History" button is available on the welcome page. Clicking it shows a list of all saved insight histories.

**Features**:
- Displays history entries sorted by date (newest first)
- Shows key information for each entry:
  - Display name with date/time (e.g., "Dec 31, 2025 2:30 PM")
  - Number of emails analyzed
  - Folder names
  - Time range (e.g., "Last 7 Days")
- Click any history entry to load it
- Delete button (🗑️) for each entry

**Implementation Files**:
- `src/providers/sidebarViewProvider.ts` - Added:
  - `showHistory()` method
  - `showHistoryList()` JavaScript function in webview
  - History view UI with entry cards
  - Message handlers for `showHistory`, `loadHistory`, `deleteHistory`

### 4. **History Loading and Restoration**

When a user clicks on a history entry:
1. **Sidebar Email List** - Restores the email list with grouping by priority and similar subjects
2. **Dashboard** - Restores the full insights dashboard with all charts and metrics
3. The restored state looks exactly as it did when the insight was originally generated

**Implementation Files**:
- `src/providers/sidebarViewProvider.ts` - Added:
  - `loadHistory()` method
  - `createInsightsFromHistory()` helper to convert saved data
- `src/services/historyManager.ts` - `loadHistoryData()` method reads all files

### 5. **New Types**

Added comprehensive type definitions for history data:

```typescript
export interface InsightHistoryMetadata {
    id: string;                    // Unique ID (timestamp-based)
    timestamp: string;              // ISO 8601 format
    displayName: string;            // User-friendly name
    emailCount: number;             // Number of emails in analysis
    folderName: string | string[];  // Mail folder(s) analyzed
    timeRange: string;              // Human-readable time range
    analysisFilePath: string;       // Path to analysis.json
    insightsFilePath: string;       // Path to insights.json
}

export interface InsightHistoryData {
    metadata: InsightHistoryMetadata;
    analysisResponse: AnalysisResponse;  // From llmService.analyzeEmails
    insightsSummary: any;                // From llmService.generateInsightsSummary
    emails: Email[];                     // Original email data
}
```

## User Workflow

### Setup
1. Open Settings (⚙️ icon in sidebar)
2. Enter a local folder path in "History Storage Path" field
3. Save settings

### Using History
1. Run an email analysis as normal
2. History is automatically saved upon completion
3. Click "📋 View History" button on welcome page
4. Browse saved insights
5. Click any entry to load it
6. Delete old entries using 🗑️ button

## Technical Details

### File Locations
- **Service**: `src/services/historyManager.ts` (new)
- **Types**: `src/types/index.ts` (modified)
- **Settings**: `src/services/settingsManager.ts` (modified)
- **Orchestrator**: `src/orchestrators/emailInsightsOrchestrator.ts` (modified)
- **Sidebar Provider**: `src/providers/sidebarViewProvider.ts` (modified)
- **Extension**: `src/extension.ts` (modified)

### Key Dependencies
- Node.js `fs` module for file operations
- Node.js `path` module for path manipulation
- VS Code Extension Context for singleton pattern

### Error Handling
- Validates storage path before saving
- Creates directories if they don't exist
- Gracefully handles missing or corrupt history files
- Doesn't fail the analysis if history saving fails
- Shows user-friendly error messages

## Benefits

1. **Review Past Insights** - Revisit email analyses from any date
2. **Track Progress** - Compare insights over time to see email patterns
3. **Share Analysis** - Export and share insight files with team members
4. **Offline Access** - View past insights without re-running analysis or needing LLM access
5. **No Data Loss** - Keep insights even if VS Code state is cleared

## Future Enhancements

Potential improvements for future versions:
- Export history to PDF or HTML report
- Search/filter history by date range or folder
- Compare two different histories side-by-side
- Auto-cleanup old history entries (configurable retention)
- Cloud storage integration (OneDrive, SharePoint)
- History statistics dashboard
- Tags and custom notes for history entries
