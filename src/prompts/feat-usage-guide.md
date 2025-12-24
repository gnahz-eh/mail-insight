Analysis this vscode plugin, help me perfect the user experience, let me clear my requirement:
1. When the user choose this extension, should show the welcome page with the usage guide. In the right top conner should have a button with "Home" icon, when user click this button, should always show the welcome page with usage guide. Remove the refresh button, same usage with home button.
2. In the welcome page with usage guide, the launch button should not take effect until user have already configure the setting. After the user configure the setting once, the launch button should always take effect. This may happen after show a window to user that save the setting successfully.
3. Before the user launch their first insight (I will call each launch as an "insight"), the side bar should always show the welcome page with usage guide. After the user launch their first insight, the side bar should always show the last insight result when user open the side bar. Each insight could be treated as a session, the last insight result means the last session result. Could use the globalState to store it.
4. When the user go outside to other extensions and come back to this extension, the side bar should always show the last insight result if user have already launch at least one insight, otherwise should show the welcome page with usage guide.

Here are some ways to store data in a VS Code extension you could take reference:

1. globalState & workspaceState (Memento API)
- context.globalState - persists across all workspaces
- context.workspaceState - persists per workspace
- Key-value storage, automatically synchronized

2. secrets (SecretStorage API)
- context.secrets - for sensitive data (tokens, passwords)
- Encrypted storage using OS keychain

3. Configuration API
- User settings exposed via Settings UI
- Define in package.json contributes.configuration

4. File storage
- context.globalStorageUri - extension-specific folder
- context.storageUri - workspace-specific folder
- Use for larger data (logs, caches, databases)

Recommendations:
- User preferences → Configuration API
- Session data → globalState/workspaceState
- Auth tokens → secrets
- Large/complex data → File storage (can use SQLite, JSON files)