# History Feature Testing Checklist

## Prerequisites
- Extension compiled successfully (`npm run compile`)
- Valid Outlook access token configured
- Access to Outlook mailbox

## Test Cases

### 1. Configuration Tests
- [ ] Open Settings page
- [ ] Verify "History Storage Path (Optional)" field is visible
- [ ] Enter an absolute path (e.g., `C:\Users\YourName\Documents\MailInsights`)
- [ ] Save settings
- [ ] Reopen settings and verify path is persisted

### 2. History Saving Tests
- [ ] Run a complete email analysis (all 8 steps)
- [ ] Check the configured storage path
- [ ] Verify a new folder was created with format `YYYYMMDD_HHMMSS`
- [ ] Verify the folder contains 4 files:
  - `analysis.json` (should contain email analyses with priorities)
  - `insights.json` (should contain dashboard data)
  - `emails.json` (should contain original email data)
  - `metadata.json` (should contain display information)
- [ ] Open each JSON file to verify content is valid

### 3. History View Tests
- [ ] Click "📋 View History" button on welcome page
- [ ] Verify history list displays
- [ ] Verify each history entry shows:
  - Date/time (e.g., "Dec 31, 2025 2:30 PM")
  - Email count
  - Folder name(s)
  - Time range
- [ ] Verify entries are sorted by date (newest first)

### 4. History Loading Tests
- [ ] Click on a history entry
- [ ] Verify sidebar email list restores with:
  - Emails grouped by priority
  - Similar subject grouping
  - Correct analysis data for each email
- [ ] Verify dashboard opens automatically
- [ ] Verify dashboard shows:
  - Priority Distribution chart
  - Communication Source chart
  - Action Plan section
  - Category Breakdown section
  - All metrics and insights
- [ ] Click on different emails to verify details load correctly

### 5. History Deletion Tests
- [ ] In history view, click the 🗑️ button on an entry
- [ ] Verify confirmation dialog appears
- [ ] Confirm deletion
- [ ] Verify entry is removed from history list
- [ ] Verify folder is deleted from storage path

### 6. Edge Cases
- [ ] Test with empty history storage path (should disable saving)
- [ ] Test with invalid storage path (should show error)
- [ ] Test with path that doesn't exist (should create it)
- [ ] Test with read-only path (should show error)
- [ ] Test loading history when storage path is changed
- [ ] Test with no history entries (should show empty state)
- [ ] Run multiple analyses and verify all are saved
- [ ] Test with single folder vs multiple folders selection

### 7. Integration Tests
- [ ] Verify existing functionality still works:
  - Settings save/load
  - Launch options
  - Email analysis
  - Dashboard rendering
  - Email filtering (by action plan/category)
- [ ] Verify state restoration after VS Code reload
- [ ] Verify history persists after clearing extension state

## Expected Behavior

### Success Indicators
✅ All JSON files are valid and can be parsed
✅ History list populates correctly
✅ Loading history restores both sidebar and dashboard
✅ UI is responsive and intuitive
✅ No errors in VS Code Developer Console
✅ No TypeScript compilation errors

### Known Limitations
- History is stored locally only (no cloud sync)
- Large history folders may take time to load
- Deleted history cannot be recovered
- History path must be configured manually

## Troubleshooting

### Issue: History not saving
- Check VS Code Developer Console for errors
- Verify storage path has write permissions
- Verify analysis completes all 8 steps successfully

### Issue: History list empty
- Verify storage path is configured correctly
- Check if folder exists and contains subdirectories
- Verify metadata.json files exist in subdirectories

### Issue: History load fails
- Check if JSON files are corrupted
- Verify all 4 required files exist in history folder
- Check VS Code Developer Console for specific error

## Performance Notes
- First history load may be slow if many entries exist
- Consider limiting to ~100 history entries for best performance
- Large email datasets (>1000 emails) may create large JSON files
