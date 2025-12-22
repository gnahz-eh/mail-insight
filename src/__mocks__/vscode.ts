// Mock VS Code module for testing
export const vscode = {
  ExtensionContext: class ExtensionContext {},
  Uri: {
    parse: (path: string) => ({ fsPath: path })
  },
  window: {
    showInformationMessage: jest.fn(),
    showErrorMessage: jest.fn(),
    showWarningMessage: jest.fn(),
    createWebviewPanel: jest.fn(),
    withProgress: jest.fn()
  },
  commands: {
    registerCommand: jest.fn(),
    executeCommand: jest.fn()
  },
  workspace: {
    getConfiguration: jest.fn()
  }
};

export default vscode;
