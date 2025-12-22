import * as vscode from 'vscode';
import { EmailAnalysisResult, AnalysisResponse } from '../types';

export class LLMService {
    /**
     * Analyze emails using the language model
     */
    public async analyzeEmails(prompt: string, cancellationToken?: vscode.CancellationToken): Promise<string> {
        try {
            // Try to get available language models
            const models = await vscode.lm.selectChatModels({
                vendor: 'copilot',
                family: 'gpt-4'
            });

            if (models.length === 0) {
                // Fallback to any available model
                const allModels = await vscode.lm.selectChatModels();
                if (allModels.length > 0) {
                    return await this.sendRequest(allModels[0], prompt, cancellationToken);
                }
                throw new Error('No language models available. Please ensure GitHub Copilot is installed and active.');
            }

            return await this.sendRequest(models[0], prompt, cancellationToken);
        } catch (error) {
            throw new Error(`LLM analysis failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    /**
     * Generate insights summary using the language model
     */
    public async generateInsightsSummary(prompt: string, cancellationToken?: vscode.CancellationToken): Promise<string> {
        try {
            const models = await vscode.lm.selectChatModels({
                vendor: 'copilot',
                family: 'gpt-4'
            });

            if (models.length === 0) {
                const allModels = await vscode.lm.selectChatModels();
                if (allModels.length > 0) {
                    return await this.sendRequest(allModels[0], prompt, cancellationToken);
                }
                throw new Error('No language models available.');
            }

            return await this.sendRequest(models[0], prompt, cancellationToken);
        } catch (error) {
            throw new Error(`Insights generation failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    /**
     * Send request to language model and stream response
     */
    private async sendRequest(
        model: vscode.LanguageModelChat,
        prompt: string,
        cancellationToken?: vscode.CancellationToken
    ): Promise<string> {
        const messages = [
            vscode.LanguageModelChatMessage.User(prompt)
        ];

        const token = cancellationToken || new vscode.CancellationTokenSource().token;
        
        try {
            const response = await model.sendRequest(messages, {}, token);
            
            let result = '';
            for await (const fragment of response.text) {
                if (token.isCancellationRequested) {
                    throw new Error('Request was cancelled');
                }
                result += fragment;
            }

            if (!result || result.trim().length === 0) {
                throw new Error('Received empty response from language model');
            }

            return result;
        } catch (error) {
            if (error instanceof Error && error.message.includes('cancelled')) {
                throw error;
            }
            throw new Error(`Failed to get response from language model: ${error instanceof Error ? error.message : String(error)}`);
        }
    }

    /**
     * Parse analysis response from LLM (assuming JSON format)
     */
    public parseAnalysisResponse(response: string): AnalysisResponse | null {
        try {
            // Try to extract JSON from markdown code blocks
            const jsonMatch = response.match(/```json\s*([\s\S]*?)\s*```/);
            const jsonString = jsonMatch ? jsonMatch[1] : response;

            const parsed = JSON.parse(jsonString.trim());
            
            // Validate structure
            if (!parsed.emailAnalyses || !Array.isArray(parsed.emailAnalyses)) {
                return null;
            }

            return parsed as AnalysisResponse;
        } catch (error) {
            console.warn('Failed to parse analysis response as JSON:', error);
            return null;
        }
    }

    /**
     * Check if language model is available
     */
    public async isAvailable(): Promise<boolean> {
        try {
            const models = await vscode.lm.selectChatModels();
            return models.length > 0;
        } catch (error) {
            return false;
        }
    }

    /**
     * Get available model info
     */
    public async getModelInfo(): Promise<{ vendor: string; family: string; version: string; }[]> {
        try {
            const models = await vscode.lm.selectChatModels();
            return models.map((model: vscode.LanguageModelChat) => ({
                vendor: model.vendor,
                family: model.family,
                version: model.version
            }));
        } catch (error) {
            return [];
        }
    }
}
