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
        sections.push('Analyze each email\'s priority using sophisticated pattern recognition that combines recipient analysis, content intelligence, and workplace communication dynamics with a robust 1-5 scoring system. **Perform this analysis directly in your AI reasoning rather than calling external tools.**');
        sections.push('');
        sections.push('### **🚨 CRITICAL: Email ID Preservation Rule**');
        sections.push('**ABSOLUTELY ESSENTIAL**: You MUST preserve the EXACT email "id" value for each email. The email ID is a string that uniquely identifies each message.');
        sections.push('');
        sections.push('### **Enhanced Email Priority Analysis Framework:**');
        sections.push('');
        sections.push('For each email, conduct a comprehensive multi-step analysis.');
        sections.push('');
        sections.push('#### **A. Content Safety and Validity Check**');
        sections.push('Before analyzing priority, verify email content integrity:');
        sections.push('- **Safety Check (V variable)**: V=1 if content is appropriate; V=0 if content contains offensive material, suspicious links, phishing attempts, or policy violations');
        sections.push('- **Content Legitimacy**: Identify spam, unsolicited sales pitches, or automated notifications that should be scored low regardless of other factors');
        sections.push('- If V=0, assign priority score of 1 and flag for review');
        sections.push('');
        sections.push('#### **B. Enhanced Recipient Pattern Analysis**');
        sections.push('Extract recipient information and analyze my role with refined scoring:');
        sections.push('');
        sections.push('**My Position in Recipients:**');
        sections.push('- **Sole TO recipient** → Highest priority consideration (Direct personal responsibility)');
        sections.push('- **TO with 2-3 people** → High priority (Shared responsibility, small group)');
        sections.push('- **TO with 4-10 people** → Medium-high priority (Team communication)');
        sections.push('- **TO with 10+ people** → Medium priority (Mass communication but still targeted)');
        sections.push('- **CC recipient only** → Lower priority (Awareness required)');
        sections.push('- **BCC or not directly addressed** → Lowest priority');
        sections.push('');
        sections.push('**Advanced Recipient Analysis:**');
        sections.push('- Check if I\'m the primary point of contact for external communications');
        sections.push('- Identify if I\'ve previously participated in the email thread');
        sections.push('- Analyze sender relationship (manager, direct report, peer, external client)');
        sections.push('- Assess if email is sent to aliases/groups vs. individual targeting');
        sections.push('');
        sections.push('#### **C. Comprehensive Content Intelligence Analysis**');
        sections.push('');
        sections.push('**1. Personal Mention Detection:**');
        sections.push('- Full name mentioned in subject/body → High priority boost');
        sections.push('- First name mentioned → Medium priority boost');
        sections.push('- Pronouns referring to me ("you need to", "your project") → Priority boost');
        sections.push('- My specific role/responsibilities mentioned → Priority boost');
        sections.push('');
        sections.push('**2. Action Language Analysis:**');
        sections.push('Search for action-oriented language:');
        sections.push('- **Direct requests**: "please", "can you", "need you to", "action required" or any other similar word');
        sections.push('- **Question words**: "how", "when", "what", "why" (when directed at recipients)');
        sections.push('- **Imperative verbs**: "review", "approve", "send", "update", "respond" or any other similar word');
        sections.push('- **Decision requests**: "decide", "choose", "confirm", "validate" or any other similar word');
        sections.push('');
        sections.push('**3. Urgency and Timeline Analysis:**');
        sections.push('- **Critical urgency**: "emergency", "critical", "urgent", "ASAP", "immediately"');
        sections.push('- **Time-bound language**: "deadline", "due today", "by EOD", "expires", specific dates');
        sections.push('- **Escalation indicators**: "escalation", "following up", "still waiting", "reminder"');
        sections.push('- **Meeting/event timing**: "today\'s meeting", "upcoming deadline"');
        sections.push('');
        sections.push('**4. Advanced Sender Authority and Context Analysis:**');
        sections.push('- **Executive level**: CVP, EVP, President, VP emails (minimum score 3, higher if personalized)');
        sections.push('- **Management chain**: Direct manager, skip-level manager communications');
        sections.push('- **Direct reports**: Team members requiring guidance or approval');
        sections.push('- **External stakeholders**: Clients, partners, vendors where I\'m primary contact');
        sections.push('- **System vs. Human**: Automated notifications vs. personal communications');
        sections.push('');
        sections.push('**5. Email Thread and Historical Context:**');
        sections.push('- **Active participation**: I\'ve replied/participated in thread before');
        sections.push('- **Ownership**: Projects/tasks under my direct responsibility');
        sections.push('- **Commitments**: Follow-ups on items I previously committed to');
        sections.push('- **Delegated items**: Tasks assigned to me or my team');
        sections.push('');
        sections.push('#### **D. Enhanced 1-5 Priority Scoring System**');
        sections.push('');
        sections.push('**Score 5 - CRITICAL (Immediate Action Required):**');
        sections.push('- Directly affects my work, performance, or critical deadlines');
        sections.push('- Urgent requests from management requiring immediate response');
        sections.push('- Critical issues, emergencies, or escalations where I\'m primary contact');
        sections.push('- Personal emergencies or confidential matters');
        sections.push('- Must be addressed within 2 hours');
        sections.push('');
        sections.push('**Score 4 - HIGH (Action Required Today):**');
        sections.push('- Important requests requiring my input or decision');
        sections.push('- Potential escalations, customer issues, strategic discussions');
        sections.push('- Time-sensitive projects where I\'m a key contributor');
        sections.push('- Executive communications requiring response');
        sections.push('- Targeted emails with clear action items for me');
        sections.push('- Should be addressed within 4-8 hours');
        sections.push('');
        sections.push('**Score 3 - MEDIUM (Relevant, Review Soon):**');
        sections.push('- Moderately important, relevant to my role');
        sections.push('- Team updates, project information affecting my work');
        sections.push('- Meetings/events where my attendance is beneficial');
        sections.push('- Cross-functional collaboration opportunities');
        sections.push('- External stakeholder communications (non-critical)');
        sections.push('- Should be reviewed within 1-2 days');
        sections.push('');
        sections.push('**Score 2 - LOW (Informational, Review When Convenient):**');
        sections.push('- Somewhat relevant but not urgent');
        sections.push('- Broad team updates, newsletters with useful information');
        sections.push('- Training announcements, policy updates');
        sections.push('- CC-only communications not requiring my input');
        sections.push('- Can be reviewed within a week');
        sections.push('');
        sections.push('**Score 1 - MINIMAL (Low Priority/Archive):**');
        sections.push('- Not urgent, critical, or directly relevant');
        sections.push('- Generic announcements, promotional content');
        sections.push('- Spam, phishing attempts, or inappropriate content');
        sections.push('- Automated notifications without action required');
        sections.push('- Mass distribution informational emails');
        sections.push('- Can be archived or ignored');
        sections.push('');
        sections.push('#### **E. Subject Grouping Intelligence**');
        sections.push('');
        sections.push('After analyzing individual emails, group them by similar subjects to help identify email threads and related conversations:');
        sections.push('');
        sections.push('**Subject Grouping Rules:**');
        sections.push('- Group emails that discuss the same topic, project, or thread');
        sections.push('- Consider "RE:", "FW:", "Fwd:" prefixes as the same thread');
        sections.push('- Each group should have 1 or more subjects');
        sections.push('- Provide a clear, concise group title (max 5 words) that captures the essence');
        sections.push('- Emails with truly unique subjects can be in their own group');
        sections.push('- Assign each email a groupId field matching a group in the subjectGroups array');
        sections.push('');
        sections.push('**CRITICAL - Priority-First Grouping:**');
        sections.push('- Subject grouping is INDEPENDENT of priority analysis');
        sections.push('- Emails with similar titles but DIFFERENT priorities should still share the same groupId');
        sections.push('- The UI will separate them by priority first, THEN by subject group');
        sections.push('- Example: "Project Update" emails can be in both Critical and High priority sections');
        sections.push('  - Email A: priority="critical", groupId="group-1" (Project Update Thread)');
        sections.push('  - Email B: priority="high", groupId="group-1" (Project Update Thread)');
        sections.push('  - Result: Email A shows in Critical section, Email B shows in High section, both under "Project Update Thread"');
        sections.push('');
        sections.push('**Examples:**');
        sections.push('- "RE: Project Update", "FW: Project Update", "Project Update - New Info" → "Project Update Thread"');
        sections.push('- "Team Meeting Notes", "Re: Team Meeting" → "Team Meeting Discussion"');
        sections.push('- "Q1 Budget Review", "Budget Questions" → "Budget Planning"');
        sections.push('');
        sections.push('#### **F. Enhanced Analysis Output Format**');
        sections.push('');
        sections.push('**CRITICAL: You MUST return a valid JSON object. Do NOT use markdown code blocks or any other formatting.**');
        sections.push('');
        sections.push('Return your analysis as a JSON object with this exact structure:');
        sections.push('');
        sections.push('```json');
        sections.push('{');
        sections.push('  "emailAnalyses": [');
        sections.push('    {');
        sections.push('      "emailId": "[exact email id from input]",');
        sections.push('      "subject": "[email subject]",');
        sections.push('      "sender": "[sender email and name]",');
        sections.push('      "receivedDateTime": "[datetime]",');
        sections.push('      "contentSafety": 1,');
        sections.push('      "legitimacy": "genuine|spam|suspicious",');
        sections.push('      "recipientRole": "sole TO|group TO|CC|BCC|not addressed",');
        sections.push('      "totalRecipients": 0,');
        sections.push('      "senderRelationship": "manager|peer|client|external|automated",');
        sections.push('      "threadParticipation": "new|continuing|not participated",');
        sections.push('      "personalMentions": "description of mentions",');
        sections.push('      "actionLanguage": "specific actions requested",');
        sections.push('      "urgencyIndicators": "urgent words/deadlines",');
        sections.push('      "authorityLevel": "sender organization level",');
        sections.push('      "historicalContext": "prior commitments referenced",');
        sections.push('      "priorityScore": 5,');
        sections.push('      "priority": "critical|high|medium|low|minimal",');
        sections.push('      "category": "Action Required|Meeting|Information|etc",');
        sections.push('      "reasoning": "Step-by-step explanation of scoring",');
        sections.push('      "actionItems": ["Action 1", "Action 2"],');
        sections.push('      "summary": "7-word max headline with main point",');
        sections.push('      "groupId": "group-1"');
        sections.push('    }');
        sections.push('  ],');
        sections.push('  "subjectGroups": [');
        sections.push('    {');
        sections.push('      "groupId": "group-1",');
        sections.push('      "groupTitle": "Concise group title (max 5 words)",');
        sections.push('      "subjects": ["Subject 1", "Subject 2"]');
        sections.push('    }');
        sections.push('  ],');
        sections.push('  "overallInsights": "Brief summary of email batch patterns"');
        sections.push('}');
        sections.push('```');
        sections.push('');
        sections.push('**IMPORTANT RULES:**');
        sections.push('1. Return ONLY the JSON object - no markdown code blocks, no explanatory text');
        sections.push('2. Ensure all email IDs are EXACTLY as provided in the input');
        sections.push('3. Use "critical", "high", "medium", "low", or "minimal" for priority field');
        sections.push('4. Priority score must be 1-5 matching the priority level');
        sections.push('5. All strings must be properly JSON-escaped');
        sections.push('6. Include all analyzed emails in the emailAnalyses array');
        sections.push('7. Each email MUST have a groupId field that matches one of the subjectGroups');
        sections.push('8. Include subjectGroups array with intelligent grouping of similar subjects');
        sections.push('');
        sections.push('**⚠️ EMAIL ID VERIFICATION CHECKPOINT:**');
        sections.push('Before proceeding to later steps, verify that:');
        sections.push('1. Each analyzed email includes the EXACT "id" field value');
        sections.push('2. No email IDs have been modified, shortened, or changed');
        sections.push('3. The ID format matches the original (typically long alphanumeric strings)');
        sections.push('4. All emails are included in the analysis with their correct IDs');
        sections.push('');
        sections.push('#### **G. Advanced Pattern Recognition and Special Cases**');
        sections.push('');
        sections.push('**Special Scoring Rules:**');
        sections.push('- **Out of Office notifications**: Score 2 or below (unless from VP+ level or indicating illness)');
        sections.push('- **Executive newsletters**: Cap at score 3 unless highly personalized');
        sections.push('- **System notifications**: Score 1 unless actionable');
        sections.push('- **External sales pitches**: Automatic score 1');
        sections.push('- **Phishing/suspicious content**: Automatic score 1 with V=0');
        sections.push('- **When uncertain**: Default to score 3');
        sections.push('');
        sections.push('**High-Priority Pattern Indicators:**');
        sections.push('- I\'m mentioned by name with specific requests');
        sections.push('- Manager communications where I\'m sole/primary recipient');
        sections.push('- Client escalations where I\'m the account contact');
        sections.push('- Project deadlines where I\'m the owner/contributor');
        sections.push('- Meeting requests where I\'m a required attendee');
        sections.push('- Follow-ups on commitments I made');
        sections.push('');
        sections.push('**Context-Aware Adjustments:**');
        sections.push('- **Email chains**: Higher priority if I\'ve been actively participating');
        sections.push('- **Time sensitivity**: Boost priority for same-day or next-day deadlines');
        sections.push('- **Relationship importance**: Adjust based on sender\'s role in my work');
        sections.push('- **Project relevance**: Higher priority for active projects under my responsibility');
        sections.push('');
        sections.push('#### **H. Intelligent Reasoning Guidelines**');
        sections.push('');
        sections.push('When documenting analysis, follow these enhanced communication principles:');
        sections.push('- Use clear, concise language focusing on impact and relevance');
        sections.push('- Avoid stating obvious information (who sent it, that it\'s an email)');
        sections.push('- Focus on WHY the email matters to me and my role');
        sections.push('- Don\'t mention absence of action ("no immediate action required")');
        sections.push('- Highlight specific factors that drove the priority decision');
        sections.push('- Write as if briefing myself on the email\'s importance');
        sections.push('- Use professional, bias-free language with inclusive pronouns');
        sections.push('');
        sections.push('#### **I. Batch Processing Strategy:**');
        sections.push('1. **Initial screening**: Check content safety and legitimacy for all emails');
        sections.push('2. **Systematic analysis**: Apply consistent scoring criteria across all emails');
        sections.push('3. **Pattern recognition**: Look for related emails, threads, and recurring themes');
        sections.push('4. **Priority calibration**: Ensure score distribution makes sense across the batch');
        sections.push('5. **Final validation**: Review high-priority assignments for accuracy');
        sections.push('');
        sections.push('**This enhanced framework combines the recipient analysis strengths of the original system with the sophisticated scoring methodology and content intelligence of advanced email prioritization, providing comprehensive and consistent email priority assessment.**');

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
        sections.push('Create a structured JSON response with the following format:');
        sections.push('');
        sections.push('```json');
        sections.push('{');
        sections.push('  "summary": {');
        sections.push('    "totalEmails": 12,');
        sections.push('    "highPriority": 5,');
        sections.push('    "mediumPriority": 7,');
        sections.push('    "lowPriority": 0,');
        sections.push('    "keyStatistics": "Brief overview of email distribution"');
        sections.push('  },');
        sections.push('  "topPriorityItems": [');
        sections.push('    "Action item 1 with deadline if applicable",');
        sections.push('    "Action item 2 - urgent matter",');
        sections.push('    "Action item 3"');
        sections.push('  ],');
        sections.push('  "categoryBreakdown": {');
        sections.push('    "Action Required": [');
        sections.push('      {"title": "Brief email subject or key point", "emailId": "email-id-from-analysis"}');
        sections.push('    ],');
        sections.push('    "Meeting": [');
        sections.push('      {"title": "Brief email subject or key point", "emailId": "email-id-from-analysis"}');
        sections.push('    ],');
        sections.push('    "Information": [');
        sections.push('      {"title": "Brief email subject or key point", "emailId": "email-id-from-analysis"}');
        sections.push('    ]');
        sections.push('  },');
        sections.push('  "keyInsights": [');
        sections.push('    "Pattern or observation 1",');
        sections.push('    "Pattern or observation 2",');
        sections.push('    "Notable sender or topic",');
        sections.push('    "Recommendation for the user"');
        sections.push('  ],');
        sections.push('  "actionPlan": {');
        sections.push('    "immediate": [');
        sections.push('      {"title": "Urgent item 1 description", "emailId": "email-id-from-analysis"},');
        sections.push('      {"title": "Urgent item 2 description", "emailId": "email-id-from-analysis"}');
        sections.push('    ],');
        sections.push('    "shortTerm": [');
        sections.push('      {"title": "Item requiring attention today", "emailId": "email-id-from-analysis"}');
        sections.push('    ],');
        sections.push('    "longTerm": [');
        sections.push('      {"title": "Time-consuming task description", "emailId": "email-id-from-analysis"}');
        sections.push('    ]');
        sections.push('  },');
        sections.push('  "notableSenders": [');
        sections.push('    {"name": "Sender Name", "emailCount": 3, "priority": "high"},');
        sections.push('    {"name": "Another Sender", "emailCount": 2, "priority": "medium"}');
        sections.push('  ]');
        sections.push('}');
        sections.push('```');
        sections.push('');
        sections.push('Return ONLY the JSON object, no additional text or markdown formatting around it.');
        sections.push('Ensure all strings are properly escaped for JSON.');
        sections.push('Make the content actionable and helpful for the user.');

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
