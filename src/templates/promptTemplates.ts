import { Email, ExtendedUserProfile, MailInsightsSettings, PriorityHint } from '../types';

export class PromptTemplates {
    /**
     * Build the system prompt for email analysis
     */
    public static buildEmailAnalysisPrompt(
        emails: Email[],
        userProfile: ExtendedUserProfile,
        settings: MailInsightsSettings
    ): string {
        const sections: string[] = [];

        // Header
        sections.push('# Email Analysis Task');
        sections.push('');
        sections.push('You are an advanced email analysis assistant. Your task is to analyze a set of emails and provide detailed insights based on user-defined priorities and preferences.');
        sections.push('');

        // User Profile Section
        sections.push('## User Profile');
        sections.push(`- Name: ${userProfile.displayName}`);
        sections.push(`- Email: ${userProfile.mail}`);
        if (userProfile.jobTitle) {
            sections.push(`- Job Title: ${userProfile.jobTitle}`);
        }
        if (userProfile.department) {
            sections.push(`- Department: ${userProfile.department}`);
        }

        if (userProfile.manager) {
            sections.push('');
            sections.push('### Manager');
            sections.push(`- Name: ${userProfile.manager.displayName}`);
            sections.push(`- Email: ${userProfile.manager.mail}`);
            if (userProfile.manager.jobTitle) {
                sections.push(`- Title: ${userProfile.manager.jobTitle}`);
            }
        }

        if (userProfile.peers && userProfile.peers.length > 0) {
            sections.push('');
            sections.push('### Peers (Team Members)');
            userProfile.peers.slice(0, 5).forEach(peer => {
                sections.push(`- ${peer.displayName} (${peer.mail})`);
            });
            if (userProfile.peers.length > 5) {
                sections.push(`- ... and ${userProfile.peers.length - 5} more peers`);
            }
        }

        if (userProfile.directReports && userProfile.directReports.length > 0) {
            sections.push('');
            sections.push('### Direct Reports');
            userProfile.directReports.forEach(report => {
                sections.push(`- ${report.displayName} (${report.mail})`);
            });
        }

        sections.push('');

        // User Preferences Section
        sections.push('## User Preferences and Priorities');
        sections.push('');

        // Important items (free text)
        if (settings.importantFreeText && settings.importantFreeText.trim().length > 0) {
            sections.push('### What is Important (Free Text)');
            sections.push(settings.importantFreeText);
            sections.push('');
        }

        // Important hints (sorted by priority high to low)
        if (settings.importantHints && settings.importantHints.length > 0) {
            sections.push('### Important Topics (Sorted by Priority)');
            const sortedImportant = [...settings.importantHints].sort((a, b) => b.priority - a.priority);
            sortedImportant.forEach(hint => {
                sections.push(`- **${hint.name}** (Priority: ${hint.priority}/5)`);
            });
            sections.push('');
        }

        // Not important hints (sorted by priority low to high, since higher number = less important)
        if (settings.notImportantHints && settings.notImportantHints.length > 0) {
            sections.push('### Less Important Topics (Sorted by Less Importance)');
            const sortedNotImportant = [...settings.notImportantHints].sort((a, b) => b.priority - a.priority);
            sortedNotImportant.forEach(hint => {
                sections.push(`- **${hint.name}** (Importance Level: ${hint.priority}/5 - higher means less important)`);
            });
            sections.push('');
        }

        // Emails to Analyze
        sections.push('## Emails to Analyze');
        sections.push('');
        sections.push(`Total: ${emails.length} emails`);
        sections.push('');

        emails.forEach((email, index) => {
            sections.push(`### Email ${index + 1}`);
            sections.push(`- **ID**: ${email.id}`);
            sections.push(`- **Subject**: ${email.subject}`);
            sections.push(`- **From**: ${email.from.name} <${email.from.address}>`);
            sections.push(`- **To**: ${email.recipients.map(r => `${r.name} <${r.address}>`).join(', ')}`);
            sections.push(`- **Received**: ${new Date(email.receivedDateTime).toLocaleString()}`);
            if (email.hasAttachments) {
                sections.push(`- **Has Attachments**: Yes`);
            }
            if (email.importance) {
                sections.push(`- **Importance Flag**: ${email.importance}`);
            }
            sections.push('');
            sections.push('**Body Preview**:');
            sections.push(email.bodyPreview);
            sections.push('');
            
            // Include a portion of the body if available
            if (email.body && email.body.length > 0) {
                const bodyText = this.stripHtml(email.body);
                const bodyPreview = bodyText.substring(0, 500);
                sections.push('**Body Content** (first 500 chars):');
                sections.push(bodyPreview);
                if (bodyText.length > 500) {
                    sections.push('...(truncated)');
                }
                sections.push('');
            }
            sections.push('---');
            sections.push('');
        });

        // Instructions
        sections.push('## Analysis Instructions');
        sections.push('');
        sections.push('Please analyze each email and provide the following information in JSON format:');
        sections.push('');
        sections.push('```json');
        sections.push('{');
        sections.push('  "emailAnalyses": [');
        sections.push('    {');
        sections.push('      "emailId": "email-id-here",');
        sections.push('      "priority": "high|medium|low",');
        sections.push('      "category": "Action Required|Meeting|Information|Question|Update|etc",');
        sections.push('      "actionItems": ["action 1", "action 2"],');
        sections.push('      "summary": "Brief summary of the email",');
        sections.push('      "reasoning": "Explanation of why this priority/category was assigned"');
        sections.push('    }');
        sections.push('  ],');
        sections.push('  "overallInsights": "General insights about the email collection"');
        sections.push('}');
        sections.push('```');
        sections.push('');
        sections.push('### Priority Assignment Guidelines:');
        sections.push('- **High Priority**: Urgent matters, action required, from important people (manager, senior leadership), related to user\'s important topics, mentions deadlines');
        sections.push('- **Medium Priority**: Requires attention but not urgent, meetings, questions that need response, relevant to user\'s work');
        sections.push('- **Low Priority**: Informational, newsletters, less relevant topics, matches "not important" criteria');
        sections.push('');
        sections.push('### Important Considerations:');
        sections.push('- Consider the sender\'s relationship to the user (manager, peer, direct report)');
        sections.push('- Match email content against user\'s stated priorities');
        sections.push('- Identify action items and deadlines');
        sections.push('- Categorize emails for easy organization');
        sections.push('- Provide clear reasoning for each priority assignment');

        return sections.join('\n');
    }

    /**
     * Build the prompt for generating final insights view
     */
    public static buildInsightsViewPrompt(
        analysisResponse: string,
        emailCount: number,
        userProfile: ExtendedUserProfile
    ): string {
        const sections: string[] = [];

        sections.push('# Generate Email Insights Summary');
        sections.push('');
        sections.push(`You have analyzed ${emailCount} emails for ${userProfile.displayName}. Based on the analysis results below, create a comprehensive, user-friendly insights summary.`);
        sections.push('');

        sections.push('## Analysis Results');
        sections.push('');
        sections.push(analysisResponse);
        sections.push('');

        sections.push('## Instructions');
        sections.push('');
        sections.push('Create a well-formatted Markdown document that includes:');
        sections.push('');
        sections.push('1. **Executive Summary**');
        sections.push('   - Total emails analyzed');
        sections.push('   - Priority breakdown (High/Medium/Low counts)');
        sections.push('   - Key statistics');
        sections.push('');
        sections.push('2. **Top Priority Items**');
        sections.push('   - List the most important action items');
        sections.push('   - Include deadlines if mentioned');
        sections.push('   - Highlight urgent matters');
        sections.push('');
        sections.push('3. **Category Breakdown**');
        sections.push('   - Group emails by category');
        sections.push('   - Show distribution (e.g., 5 Action Required, 3 Meetings, etc.)');
        sections.push('');
        sections.push('4. **Key Insights**');
        sections.push('   - Patterns observed in the emails');
        sections.push('   - Notable senders or topics');
        sections.push('   - Recommendations for the user');
        sections.push('');
        sections.push('5. **Action Plan**');
        sections.push('   - Suggested order to tackle emails');
        sections.push('   - Quick wins vs. time-consuming items');
        sections.push('');
        sections.push('Format the output as a clean, professional Markdown document that is easy to read and navigate.');
        sections.push('Use headings, lists, and tables where appropriate.');
        sections.push('Make it actionable and helpful for the user.');

        return sections.join('\n');
    }

    /**
     * Strip HTML tags from content
     */
    private static stripHtml(html: string): string {
        // Remove HTML tags
        let text = html.replace(/<[^>]*>/g, ' ');
        
        // Decode HTML entities
        text = text.replace(/&nbsp;/g, ' ');
        text = text.replace(/&amp;/g, '&');
        text = text.replace(/&lt;/g, '<');
        text = text.replace(/&gt;/g, '>');
        text = text.replace(/&quot;/g, '"');
        text = text.replace(/&#39;/g, "'");
        
        // Remove extra whitespace
        text = text.replace(/\s+/g, ' ').trim();
        
        return text;
    }

    /**
     * Build a simple prompt for testing
     */
    public static buildTestPrompt(): string {
        return 'Please respond with "OK" if you can receive this message.';
    }
}
