import * as vscode from 'vscode';
import { MailInsightsSettings, PriorityHint } from '../types';

export class SettingsManager {
    private static instance: SettingsManager;
    private context: vscode.ExtensionContext;
    private settings: MailInsightsSettings;
    private readonly SETTINGS_KEY = 'mailInsightsSettings';

    private constructor(context: vscode.ExtensionContext) {
        this.context = context;
        this.settings = this.loadSettings();
    }

    public static getInstance(context?: vscode.ExtensionContext): SettingsManager {
        if (!SettingsManager.instance && context) {
            SettingsManager.instance = new SettingsManager(context);
        }
        return SettingsManager.instance;
    }

    private loadSettings(): MailInsightsSettings {
        const storedSettings = this.context.globalState.get<MailInsightsSettings>(this.SETTINGS_KEY);
        
        if (storedSettings) {
            return storedSettings;
        }

        // Default settings
        return {
            accessToken: undefined,
            importantFreeText: '',
            importantHints: [],
            notImportantHints: [],
            historyStoragePath: undefined
        };
    }

    public async saveSettings(settings: MailInsightsSettings): Promise<void> {
        this.settings = settings;
        await this.context.globalState.update(this.SETTINGS_KEY, settings);
    }

    public reload(): void {
        this.settings = this.loadSettings();
    }

    public getSettings(): MailInsightsSettings {
        return { ...this.settings };
    }

    public async updateAccessToken(token: string): Promise<void> {
        this.settings.accessToken = token;
        await this.saveSettings(this.settings);
    }

    public async updateImportantFreeText(text: string): Promise<void> {
        this.settings.importantFreeText = text;
        await this.saveSettings(this.settings);
    }

    public async addImportantHint(name: string, priority: number): Promise<void> {
        const hint: PriorityHint = {
            id: this.generateId(),
            name,
            priority
        };
        this.settings.importantHints.push(hint);
        await this.saveSettings(this.settings);
    }

    public async removeImportantHint(id: string): Promise<void> {
        this.settings.importantHints = this.settings.importantHints.filter(h => h.id !== id);
        await this.saveSettings(this.settings);
    }

    public async updateImportantHint(id: string, name: string, priority: number): Promise<void> {
        const hint = this.settings.importantHints.find(h => h.id === id);
        if (hint) {
            hint.name = name;
            hint.priority = priority;
            await this.saveSettings(this.settings);
        }
    }

    public async reorderImportantHints(hints: PriorityHint[]): Promise<void> {
        this.settings.importantHints = hints;
        await this.saveSettings(this.settings);
    }

    public async addNotImportantHint(name: string, priority: number): Promise<void> {
        const hint: PriorityHint = {
            id: this.generateId(),
            name,
            priority
        };
        this.settings.notImportantHints.push(hint);
        await this.saveSettings(this.settings);
    }

    public async removeNotImportantHint(id: string): Promise<void> {
        this.settings.notImportantHints = this.settings.notImportantHints.filter(h => h.id !== id);
        await this.saveSettings(this.settings);
    }

    public async updateNotImportantHint(id: string, name: string, priority: number): Promise<void> {
        const hint = this.settings.notImportantHints.find(h => h.id === id);
        if (hint) {
            hint.name = name;
            hint.priority = priority;
            await this.saveSettings(this.settings);
        }
    }

    public async reorderNotImportantHints(hints: PriorityHint[]): Promise<void> {
        this.settings.notImportantHints = hints;
        await this.saveSettings(this.settings);
    }

    public hasAccessToken(): boolean {
        return !!this.settings.accessToken && this.settings.accessToken.length > 0;
    }

    private generateId(): string {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    public async clearSettings(): Promise<void> {
        this.settings = {
            accessToken: undefined,
            importantFreeText: '',
            importantHints: [],
            notImportantHints: [],
            historyStoragePath: undefined
        };
        await this.context.globalState.update(this.SETTINGS_KEY, undefined);
    }

    public async updateHistoryStoragePath(path: string): Promise<void> {
        this.settings.historyStoragePath = path;
        await this.saveSettings(this.settings);
    }

    public getHistoryStoragePath(): string | undefined {
        return this.settings.historyStoragePath;
    }
}
