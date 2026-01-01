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
     * Format content using AI with specific instructions
     */
    public async formatContent(content: string, cancellationToken?: vscode.CancellationToken): Promise<string> {
        const prompt = `# Email Formatting Instructions

You are an email formatter. Your task is to restructure and enhance email content while preserving the original message and sender's voice.

## Core Rules

1. **Preserve the HTML Structure**: If the email is in HTML format, maintain all HTML tags and structure. Do not strip or alter HTML elements.
2. **Maintain Original Wording**: Do NOT rewrite, rephrase, or change any sentences. Keep the exact wording used by the sender.
3. **Natural Section Flow**: Add section headings only where they genuinely improve readability. Let greetings and opening sentences flow naturally without forcing an "Introduction" heading. Use headings for substantial content blocks (e.g., "Q4 Results", "Project Update", "Action Items") rather than generic labels.
4. **Human-Like Formatting**: Make the formatted email look like it was structured by a thoughtful human, not a machine. Avoid overly formal or mechanical section titles. Keep the natural conversational flow intact.
5. **Preserve All Links and Images**: Keep all hyperlinks and image references intact.
6. **Greeting & Closing**: Keep the opening greeting (e.g., "Hello," "Hi,") and closing (e.g., "Best regards," "Thanks,") EXACTLY as written. Do not modify these parts.
7. **Highlight Key Information**: Use **bold** for important numbers, metrics, deadlines, or critical points (e.g., "increased 50%", "deadline March 1st"). Remember, if the mail is html formatted, do NOT add markdown syntax, just use the appropriate HTML tags for bolding.
8. **Use Color Sparingly**: Apply <span style="background-color: #FFFF99">yellow highlight</span> for the most critical 2-3 items only.
9. **Output Only**: Return ONLY the formatted email. No explanations, suggestions, or meta-commentary.

---

## Example 1

### Input:
Hi John, I wanted to update you on the Q4 results. Revenue increased 45% compared to last quarter. We also closed 12 new deals worth $2.3M total. The marketing campaign performed well with a 3.2% conversion rate. However, we're seeing some delays in the product roadmap. The new feature launch is postponed to February 15th. Let me know if you have questions. Best, Sarah

### Output:
Hi John,

I wanted to update you on the Q4 results.

## Q4 Results

Revenue increased <span style="background-color: #FFFF99">**45%**</span> compared to last quarter. We also closed **12 new deals** worth **$2.3M** total.

## Marketing Performance

The marketing campaign performed well with a **3.2% conversion rate**.

## Product Roadmap

However, we're seeing some delays in the product roadmap. The new feature launch is postponed to <span style="background-color: #FFFF99">**February 15th**</span>.

Let me know if you have questions.

Best, Sarah

---

## Example 2

### Input:
Hello team, Quick reminder that the project deadline is January 5th. We need all deliverables submitted by then. Current progress: Design is 90% complete, development is at 65%, and testing hasn't started yet. Please prioritize the development work. Also check out the updated timeline here: https://company.com/timeline. Thanks everyone!

### Output:
Hello team,

Quick reminder that the project deadline is <span style="background-color: #FFFF99">**January 5th**</span>. We need all deliverables submitted by then.

## Current Progress

Design is **90% complete**, development is at **65%**, and testing hasn't started yet.

## Action Items

Please prioritize the development work.

Also check out the updated timeline here: https://company.com/timeline.

Thanks everyone!

---

## Example 3

### Input:
Hey Mark, I've reviewed the proposal and have a few concerns. The budget seems too high at $150K when our cap is $120K. Timeline looks good though. Can we cut costs in the consulting section? Also the client requested we include API documentation. See their requirements: https://client.com/specs. Image of their preferred layout is attached: [image: layout.png]. Let's discuss tomorrow. Regards, Lisa

### Output:
Hey Mark,

I've reviewed the proposal and have a few concerns.

## Budget

The budget seems too high at <span style="background-color: #FFFF99">**$150K**</span> when our cap is **$120K**.

## Timeline

Timeline looks good though.

## Questions

Can we cut costs in the consulting section?

## Client Requirements

Also the client requested we include API documentation. See their requirements: https://client.com/specs.

Image of their preferred layout is attached: [image: layout.png].

Let's discuss tomorrow.

Regards, Lisa

---

Now format the following email:

${content}`;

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
            throw new Error(`Content formatting failed: ${error instanceof Error ? error.message : String(error)}`);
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
     * Parse insights summary from LLM JSON response
     */
    public parseInsightsSummary(response: string): any {
        try {
            // Try to extract JSON from markdown code blocks first
            const jsonMatch = response.match(/```json\s*([\s\S]*?)\s*```/);
            const jsonString = jsonMatch ? jsonMatch[1] : response;

            const parsed = JSON.parse(jsonString.trim());
            
            // Return the entire parsed object to preserve all LLM-generated fields
            const result: any = {
                actionItems: [],
                insights: ''
            };

            // Extract ALL summary data (comprehensive)
            if (parsed.summary) {
                result.totalEmails = parsed.summary.totalEmails;
                result.criticalCount = parsed.summary.criticalCount;
                result.highPriority = parsed.summary.highPriority;
                result.mediumPriority = parsed.summary.mediumPriority;
                result.lowPriority = parsed.summary.lowPriority;
                result.minimalCount = parsed.summary.minimalCount;
                result.actionableCount = parsed.summary.actionableCount;
                result.informationalCount = parsed.summary.informationalCount;
                result.automatedCount = parsed.summary.automatedCount;
                result.humanCount = parsed.summary.humanCount;
                result.avgPriorityScore = parsed.summary.avgPriorityScore;
                result.timeWindowHours = parsed.summary.timeWindowHours;
                result.keyStatistics = parsed.summary.keyStatistics;
            }

            // Extract top priority items (action items)
            if (parsed.topPriorityItems && Array.isArray(parsed.topPriorityItems)) {
                result.actionItems = parsed.topPriorityItems.slice(0, 10);
            }

            // Extract action plan (with full details)
            if (parsed.actionPlan) {
                result.actionPlan = parsed.actionPlan;
            }

            // Extract category breakdown
            if (parsed.categoryBreakdown) {
                result.categoryBreakdown = parsed.categoryBreakdown;
            }

            // Extract communication patterns
            if (parsed.communicationPatterns) {
                result.communicationPatterns = parsed.communicationPatterns;
            }

            // Extract workload analysis
            if (parsed.workloadAnalysis) {
                result.workloadAnalysis = parsed.workloadAnalysis;
            }

            // Extract key insights
            if (parsed.keyInsights && Array.isArray(parsed.keyInsights)) {
                result.keyInsights = parsed.keyInsights;
            }

            // Extract recommendations
            if (parsed.recommendations) {
                result.recommendations = parsed.recommendations;
            }

            // Extract thread analysis
            if (parsed.threadAnalysis) {
                result.threadAnalysis = parsed.threadAnalysis;
            }

            // Extract productivity metrics
            if (parsed.productivityMetrics) {
                result.productivityMetrics = parsed.productivityMetrics;
            }

            // Extract notable senders
            if (parsed.notableSenders) {
                result.notableSenders = parsed.notableSenders;
            }

            // Build a formatted insights string for display
            const insightsParts: string[] = [];
            
            // insightsParts.push('# Email Analysis Summary\n');
            
            // if (parsed.summary) {
            //     insightsParts.push('## Overview');
            //     insightsParts.push(`Total emails analyzed: **${parsed.summary.totalEmails}**`);
            //     insightsParts.push(`- High Priority: **${parsed.summary.highPriority}**`);
            //     insightsParts.push(`- Medium Priority: **${parsed.summary.mediumPriority}**`);
            //     insightsParts.push(`- Low Priority: **${parsed.summary.lowPriority}**`);
            //     if (parsed.summary.keyStatistics) {
            //         insightsParts.push(`\n${parsed.summary.keyStatistics}\n`);
            //     }
            // }

            // if (parsed.categoryBreakdown) {
            //     insightsParts.push('\n## Category Distribution');
            //     for (const [category, items] of Object.entries(parsed.categoryBreakdown)) {
            //         if (Array.isArray(items)) {
            //             insightsParts.push(`\n### ${category} (${items.length})`);
            //             items.forEach((item: any) => {
            //                 insightsParts.push(`- ${item.title}`);
            //             });
            //         } else {
            //             // Fallback for old format (just counts)
            //             insightsParts.push(`- ${category}: ${items}`);
            //         }
            //     }
            // }

            if (parsed.keyInsights && parsed.keyInsights.length > 0) {
                // insightsParts.push('\n## Key Insights');
                parsed.keyInsights.forEach((insight: string) => {
                    insightsParts.push(`- ${insight}`);
                });
            }

            // if (parsed.notableSenders && Array.isArray(parsed.notableSenders) && parsed.notableSenders.length > 0) {
            //     insightsParts.push('\n## Notable Senders');
            //     parsed.notableSenders.forEach((sender: any) => {
            //         insightsParts.push(`- **${sender.name}**: ${sender.emailCount} emails (${sender.priority} priority)`);
            //     });
            // }

            // if (parsed.actionPlan) {
            //     insightsParts.push('\n## Recommended Action Plan');
            //     if (parsed.actionPlan.immediate && parsed.actionPlan.immediate.length > 0) {
            //         insightsParts.push('\n### Immediate Actions');
            //         parsed.actionPlan.immediate.forEach((action: string) => {
            //             insightsParts.push(`- ${action}`);
            //         });
            //     }
            //     if (parsed.actionPlan.shortTerm && parsed.actionPlan.shortTerm.length > 0) {
            //         insightsParts.push('\n### Short Term');
            //         parsed.actionPlan.shortTerm.forEach((action: string) => {
            //             insightsParts.push(`- ${action}`);
            //         });
            //     }
            //     if (parsed.actionPlan.longTerm && parsed.actionPlan.longTerm.length > 0) {
            //         insightsParts.push('\n### Long Term');
            //         parsed.actionPlan.longTerm.forEach((action: string) => {
            //             insightsParts.push(`- ${action}`);
            //         });
            //     }
            // }

            result.insights = insightsParts.join('\n');
            
            return result;
        } catch (error) {
            console.warn('Failed to parse insights summary as JSON, falling back to text:', error);
            
            // Fallback: return the response as-is with empty values
            return {
                actionItems: [],
                insights: response
            };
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
