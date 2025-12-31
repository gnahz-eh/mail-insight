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
        sections.push('## ⚠️ CRITICAL: Email ID System');
        sections.push('');
        sections.push('**SIMPLIFIED ID SYSTEM - THIS MAKES YOUR JOB EASIER:**');
        sections.push('- Each email has a simple **Internal ID** (1, 2, 3, 4...) that you MUST use in your response');
        sections.push('- Internal IDs are easy to work with - just numbers!');
        sections.push('- DO NOT use the complex Outlook ID (AAMkADZh...) in your response');
        sections.push('- ALWAYS use the **Internal ID** field in your emailAnalyses');
        sections.push('- Internal IDs must match exactly: Email 1 gets internalId: 1, Email 2 gets internalId: 2, etc.');
        sections.push('- DO NOT duplicate internal IDs - each email has a unique number');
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
            sections.push(`- **Internal ID**: ${email.internalId || index + 1} (USE THIS ID IN YOUR RESPONSE)`);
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
        sections.push('### **Internal ID Usage - SIMPLE AND EASY**');
        sections.push('');
        sections.push('**Use the simple Internal ID (1, 2, 3...) for each email:**');
        sections.push('1. Email 1 in the list above → internalId: 1');
        sections.push('2. Email 2 in the list above → internalId: 2');
        sections.push('3. Email 3 in the list above → internalId: 3');
        sections.push('4. And so on...');
        sections.push('5. DO NOT use the complex Outlook ID (AAMkADZh...)');
        sections.push('6. VALIDATE: Your response should have internalId 1 through ${emails.length}');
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
        sections.push('      "internalId": 1,');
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
        sections.push('      "categories": ["Primary Category", "Optional Secondary Category"],');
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
        sections.push('1. **🚨 MOST CRITICAL**: Use simple Internal IDs (1, 2, 3...) not complex Outlook IDs');
        sections.push('2. Return ONLY the JSON object - no markdown code blocks, no explanatory text');
        sections.push('3. Use "critical", "high", "medium", "low", or "minimal" for priority field');
        sections.push('4. Priority score must be 1-5 matching the priority level');
        sections.push('5. All strings must be properly JSON-escaped');
        sections.push('6. Include all analyzed emails in the emailAnalyses array');
        sections.push('7. Each email MUST have a groupId field that matches one of the subjectGroups');
        sections.push('8. Include subjectGroups array with intelligent grouping of similar subjects');
        sections.push('9. **Categories: Use 1-2 categories maximum per email** - Keep it simple! Most emails need only ONE category');
        sections.push('10. **Common categories**: Action Required, Meeting, Information, Incident, Approval, Review, Update, Question, FYI');
        sections.push('11. **VERIFY before submitting**: Count your internalIds - must be 1 through ${emails.length}, all unique');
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

        sections.push('# Generate Comprehensive Email Insights Dashboard');
        sections.push('');
        sections.push('## ⚠️ CRITICAL: Email ID Data Integrity Rule');
        sections.push('');
        sections.push('**THIS IS THE MOST IMPORTANT RULE - FAILURE TO FOLLOW THIS WILL CAUSE SYSTEM MALFUNCTION:**');
        sections.push('- The analysis results below contain email IDs (e.g., \"AAMkADZhNGV...\") that uniquely identify each email');
        sections.push('- When you reference emails in action plans or category breakdowns, you MUST use the EXACT email ID from the analysis');
        sections.push('- DO NOT modify, shorten, truncate, or change email IDs in ANY way');
        sections.push('- DO NOT use the same email ID for multiple different emails or action items');
        sections.push('- DO NOT generate or make up email IDs that don\'t exist in the analysis');
        sections.push('- Email IDs are used to filter and display emails - wrong IDs will show wrong emails to the user');
        sections.push('');
        sections.push(`You have analyzed ${emailCount} emails for ${userProfile.displayName}. Your task is to create a telemetry-style dashboard that provides a holistic, data-driven understanding of their work through their emails - similar to how telemetry monitors a rocket launch.`);
        sections.push('');
        sections.push('**IMPORTANT**: The analysis results below contain the actual email data you analyzed. The JSON structure and examples that follow are templates - you must adapt them based on the ACTUAL content, priorities, categories, and patterns found in the analysis results, not follow them rigidly.');
        sections.push('');

        sections.push('## Analysis Results');
        sections.push('');
        sections.push(analysisResponse);
        sections.push('');

        sections.push('## Dashboard Requirements');
        sections.push('');
        sections.push('Create a comprehensive JSON response that transforms raw email analysis into actionable intelligence. The dashboard should:');
        sections.push('');
        sections.push('1. **Quantify Priority Distribution**: Show clear metrics on what needs attention now vs. later');
        sections.push('2. **Identify Action Items**: Extract specific tasks with urgency levels and context');
        sections.push('3. **Reveal Communication Patterns**: Highlight who\'s sending what, and why it matters');
        sections.push('4. **Surface Hidden Insights**: Find patterns, anomalies, and trends the user might miss');
        sections.push('5. **Provide Actionable Intelligence**: Give clear next steps organized by time sensitivity');
        sections.push('');
        sections.push('## ⚠️ CRITICAL RULE: Internal IDs Are System-Only');
        sections.push('');
        sections.push('**MOST IMPORTANT - READ THIS CAREFULLY:**');
        sections.push('- Internal IDs (1, 2, 3...) are ONLY for the `internalId` field in JSON objects');
        sections.push('- Internal IDs must NEVER appear in ANY user-facing text fields:');
        sections.push('  - ❌ Action Plan titles: "Review email 3" - WRONG');
        sections.push('  - ✅ Action Plan titles: "Review budget proposal from John" - CORRECT');
        sections.push('  - ❌ Key Insights: "Email 5 needs urgent response" - WRONG');
        sections.push('  - ✅ Key Insights: "Budget deadline email needs urgent response" - CORRECT');
        sections.push('  - ❌ Category titles: "Incident #2 from IT" - WRONG');
        sections.push('  - ✅ Category titles: "Server outage report from IT" - CORRECT');
        sections.push('- In ALL text fields (title, description, insight, context, etc.), reference emails by:');
        sections.push('  - Email subject: "Project Alpha update"');
        sections.push('  - Sender name: "Email from Sarah Chen"');
        sections.push('  - Content description: "Budget approval request"');
        sections.push('  - Topic/category: "Meeting invitation for Q1 planning"');
        sections.push('- Internal IDs are invisible to users - they only see your descriptive text');
        sections.push('');

        sections.push('## Required JSON Structure (Adapt to Actual Data)');
        sections.push('');
        sections.push('**Note**: The following is a template showing all possible fields. Adapt the values, counts, and content based on the ACTUAL analysis results above. If a category has no emails, you can omit it or include it with an empty array. Use actual sender names, actual categories, actual priority distributions from the analysis.');
        sections.push('');
        sections.push('```json');
        sections.push('{');
        sections.push('  "summary": {');
        sections.push('    "totalEmails": <number: total count of emails analyzed>,');
        sections.push('    "highPriority": <number: count of emails with priority=high>,');
        sections.push('    "mediumPriority": <number: count of emails with priority=medium>,');
        sections.push('    "lowPriority": <number: count of emails with priority=low>,');
        sections.push('    "criticalCount": <number: count of emails with priority=critical>,');
        sections.push('    "minimalCount": <number: count of emails with priority=minimal>,');
        sections.push('    "actionableCount": <number: count of emails requiring action>,');
        sections.push('    "informationalCount": <number: count of FYI/informational emails>,');
        sections.push('    "automatedCount": <number: count of automated/system-generated emails>,');
        sections.push('    "humanCount": <number: count of human-sent emails>,');
        sections.push('    "avgPriorityScore": <number: average priority score 1.0-5.0>,');
        sections.push('    "timeWindowHours": <number: time span of emails in hours>,');
        sections.push('    "keyStatistics": "<string: 2-3 sentences with SPECIFIC data from analysis - must include actual counts, percentages, or trends. Example: \"12 high-priority emails (60% from manager), 5 require same-day response, 8 automated notifications. Peak activity at 9-11 AM with 15 emails. 3 active threads need follow-up.\" AVOID generic statements like \"emails analyzed\" without specifics>"');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "actionPlan": {');
        sections.push('    "immediate": [');
        sections.push('      {');
        sections.push('        "title": "<string: clear, actionable task description, 7-10 words max>",');
        sections.push('        "internalId": <number: simple ID from analysis results, e.g., 1, 2, 3...>,');
        sections.push('        "priority": "<string: critical|high>",');
        sections.push('        "estimatedMinutes": <number: realistic time estimate for this task>,');
        sections.push('        "deadline": "<string: today|within 2h|by EOD|specific time if known>",');
        sections.push('        "sender": "<string: actual sender name from email>",');
        sections.push('        "categories": ["<string: category 1>", "<string: category 2>"]');
        sections.push('      }');
        sections.push('    ],');
        sections.push('    "shortTerm": [');
        sections.push('      {');
        sections.push('        "title": "<string: action needed this week, 7-10 words max>",');
        sections.push('        "internalId": <number: simple ID from analysis, e.g., 1, 2, 3>,');
        sections.push('        "priority": "<string: high|medium>",');
        sections.push('        "estimatedMinutes": <number: realistic time estimate for this task>,');
        sections.push('        "deadline": "<string: this week|by Friday|specific date>",');
        sections.push('        "sender": "<string: actual sender name from email>",');
        sections.push('        "categories": ["<string: category 1>", "<string: category 2>"]');
        sections.push('      }');
        sections.push('    ],');
        sections.push('    "longTerm": [');
        sections.push('      {');
        sections.push('        "title": "<string: future follow-up or reference item, 7-10 words max>",');
        sections.push('        "internalId": <number: simple ID from analysis, e.g., 1, 2, 3>,');
        sections.push('        "priority": "<string: medium|low>",');
        sections.push('        "estimatedMinutes": <number: realistic time estimate for this task>,');
        sections.push('        "deadline": "<string: next month|when needed|no specific deadline>",');
        sections.push('        "sender": "<string: actual sender name from email>",');
        sections.push('        "categories": ["<string: category 1>", "<string: category 2>"]');
        sections.push('      }');
        sections.push('    ],');
        sections.push('    "noAction": [');
        sections.push('      {');
        sections.push('        "title": "<string: informational email summary, 7-10 words max>",');
        sections.push('        "internalId": <number: simple ID from analysis, e.g., 1, 2, 3>,');
        sections.push('        "priority": "<string: low|minimal>",');
        sections.push('        "sender": "<string: actual sender name from email>",');
        sections.push('        "categories": ["<string: category 1>", "<string: category 2>"],');
        sections.push('        "reason": "<string: why no action needed, e.g., FYI|informational|automated notification>"');
        sections.push('      }');
        sections.push('    ]');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "categoryBreakdown": {');
        sections.push('    "<actual-category-name-from-analysis>": [');
        sections.push('      {');
        sections.push('        "title": "<string: 7-word max headline summarizing the email>",');
        sections.push('        "internalId": <number: simple ID from analysis, e.g., 1, 2, 3>,');
        sections.push('        "priority": "<string: critical|high|medium|low|minimal>",');
        sections.push('        "sender": "<string: actual sender name from email>",');
        sections.push('        "timestamp": "<string: email received datetime>"');
        sections.push('      }');
        sections.push('    ]');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "communicationPatterns": {');
        sections.push('    "topSenders": [');
        sections.push('      {');
        sections.push('        "name": "<string: actual sender name or system name>",');
        sections.push('        "emailCount": <number: how many emails from this sender>,');
        sections.push('        "avgPriority": "<string: SINGLE VALUE ONLY - choose ONE: high|medium|low - DO NOT use composite values like high-medium or medium-high>",');
        sections.push('        "type": "<string: automated|human|executive - sender type>",');
        sections.push('        "actionableRatio": <number: ratio 0.0-1.0 of actionable emails from this sender>,');
        sections.push('        "insight": "<string: one-sentence explanation of why this sender matters>"');
        sections.push('      }');
        sections.push('    ],');
        sections.push('    "communicationVolume": {');
        sections.push('      "automated": <number: count of automated/system emails>,');
        sections.push('      "human": <number: count of human-sent emails>,');
        sections.push('      "executiveLevel": <number: count of emails from executives/VPs>,');
        sections.push('      "externalStakeholders": <number: count of emails from external parties>');
        sections.push('    },');
        sections.push('    "responseRequired": {');
        sections.push('      "urgent": <number: count needing response within hours>,');
        sections.push('      "sameDay": <number: count needing response today>,');
        sections.push('      "thisWeek": <number: count needing response this week>,');
        sections.push('      "noResponse": <number: count not requiring any response>');
        sections.push('    }');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "workloadAnalysis": {');
        sections.push('    "totalEstimatedMinutes": <number: total time needed for all emails including reading and actions>,');
        sections.push('    "urgentTasksMinutes": <number: time needed for urgent/high-priority tasks>,');
        sections.push('    "routineTasksMinutes": <number: time needed for routine/low-priority tasks>,');
        sections.push('    "readingTimeMinutes": <number: estimated reading time for all emails>,');
        sections.push('    "complexity": "<string: low|medium|high - overall workload complexity assessment>",');
        sections.push('    "focusAreas": ["<string: main work category 1>", "<string: main work category 2>", ...],');
        sections.push('    "peakActivity": "<string: description of when emails arrived, e.g., Morning: X emails, Afternoon: Y emails>",');
        sections.push('    "workloadTrend": "<string: assessment of workload pattern and any notable spikes or concerns>"');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "keyInsights": [');
        sections.push('    "<string: 🎯 Priority-based insight with specific details from actual emails>",');
        sections.push('    "<string: 📊 Volume insight about actual patterns in frequency or sender distribution>",');
        sections.push('    "<string: ⚠️ Risk insight about actual issues, deadlines, or escalations found>",');
        sections.push('    "<string: 💡 Opportunity insight about actual efficiency improvements possible>",');
        sections.push('    "<string: 🔍 Pattern insight about actual recurring themes or communication styles>",');
        sections.push('    "<string: ⏰ Timing insight about when actual emails arrived and workflow implications>"');
        sections.push('  ],');
        sections.push('  ');
        sections.push('  "recommendations": [');
        sections.push('    {');
        sections.push('      "type": "<string: urgent|efficiency|communication|workflow - recommendation category>",');
        sections.push('      "title": "<string: action-oriented recommendation title>",');
        sections.push('      "description": "<string: detailed explanation of why this matters and how to act on it>",');
        sections.push('      "impact": "<string: high|medium|low - expected impact of following this recommendation>",');
        sections.push('      "effort": "<string: low|medium|high - effort required to implement>"');
        sections.push('    }');
        sections.push('  ],');
        sections.push('  ');
        sections.push('  "threadAnalysis": {');
        sections.push('    "activeThreads": <number: count of active email threads/conversations>,');
        sections.push('    "mostActiveThread": "<string: name and count of thread with most emails, e.g., Thread Name (X emails)>",');
        sections.push('    "requiresFollowup": [');
        sections.push('      {');
        sections.push('        "thread": "<string: thread name that needs follow-up>",');
        sections.push('        "status": "<string: current status, e.g., awaiting action|blocked|in progress>",');
        sections.push('        "lastUpdate": "<string: datetime of last email in thread>",');
        sections.push('        "emailCount": <number: how many emails in this thread>');
        sections.push('      }');
        sections.push('    ]');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "productivityMetrics": {');
        sections.push('    "signalToNoiseRatio": <number: ratio 0.0-1.0 of actionable to total emails>,');
        sections.push('    "actionableDensity": "<string: percentage description of emails requiring action>",');
        sections.push('    "automationOpportunity": "<string: assessment of emails that could be automated/filtered>",');
        sections.push('    "prioritizationQuality": "<string: assessment of how well priorities are distributed>",');
        sections.push('    "interruptionScore": "<string: Low|Medium|High - assessment of interrupt frequency>",');
        sections.push('    "focusRecommendation": "<string: suggested time blocking strategy based on workload>"');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "notableSenders": [');
        sections.push('    {');
        sections.push('      "name": "<string: actual sender name>",');
        sections.push('      "emailCount": <number: how many emails from this sender in this batch>,');
        sections.push('      "priority": "<string: SINGLE VALUE ONLY - choose ONE: high|medium|low - DO NOT use composite values like high-medium or medium-high>",');
        sections.push('      "relationship": "<string: manager|peer|client|automated|external - sender relationship>",');
        sections.push('      "actionRequired": <boolean: true if action typically needed, false otherwise>,');
        sections.push('      "trend": "<string: increasing|stable|decreasing - email frequency trend>",');
        sections.push('      "context": "<string: one-sentence explanation of why this sender is notable>"');
        sections.push('    }');
        sections.push('  ]');
        sections.push('}');
        sections.push('```');
        sections.push('');

        sections.push('## Analysis Guidelines');
        sections.push('');
        sections.push('### 1. Summary Statistics');
        sections.push('- Count emails by priority (critical, high, medium, low, minimal)');
        sections.push('- Calculate average priority score (1-5 scale)');
        sections.push('- Distinguish actionable vs. informational emails');
        sections.push('- Identify automated vs. human-sent messages');
        sections.push('- Provide a 2-3 sentence overview highlighting key patterns');
        sections.push('');

        sections.push('### 2. Action Plan Structure');
        sections.push('- **CRITICAL RULE**: Each email MUST appear in EXACTLY ONE action plan category (immediate, shortTerm, longTerm, OR noAction)');
        sections.push('- **VERIFICATION**: immediate + shortTerm + longTerm + noAction MUST equal totalEmails');
        sections.push('- **Immediate**: Priority 4-5 (critical/high), needs attention within hours');
        sections.push('  - Include only emails requiring urgent action today');
        sections.push('  - Estimate time needed (be realistic: 5-60 minutes per task)');
        sections.push('  - Specify clear deadlines when mentioned in emails');
        sections.push('- **Short Term**: Priority 3-4 (medium/high), needs attention this week');
        sections.push('  - Include tasks that can wait 1-3 days');
        sections.push('  - Group similar tasks for batch processing');
        sections.push('- **Long Term**: Priority 1-3 (low/medium), review when convenient');
        sections.push('  - Include informational items, future references');
        sections.push('  - Mark items that can be archived or delegated');
        sections.push('- **No Action**: Priority 1-2 (low/minimal), no action required');
        sections.push('  - Include FYI emails, informational updates, automated notifications');
        sections.push('  - Emails that are purely for awareness without any follow-up needed');
        sections.push('  - Specify reason why no action is needed (FYI, informational, automated)');
        sections.push('- **ASSIGNMENT PRIORITY**: If an email could fit multiple categories, assign it ONLY to the MOST URGENT one (immediate > shortTerm > longTerm > noAction)');
        sections.push('');

        sections.push('### 3. Category Breakdown');
        sections.push('- **CRITICAL COUNT MATCHING**: Group emails by their assigned categories from analysis');
        sections.push('- **MULTIPLE CATEGORIES**: An email can appear in MULTIPLE category sections if it has multiple categories');
        sections.push('- **EXAMPLE**: If an email has categories=["Incident", "Action Required"], it appears in both the "Incident" and "Action Required" sections');
        sections.push('- Use ACTUAL categories found in the analysis (e.g., Action Required, Meeting, Information, Incident, Approval, Review, Update, etc.)');
        sections.push('- Do NOT create categories that don\'t exist in the analysis');
        sections.push('- **VERIFICATION**: Total unique emails across all categories may be less than totalEmails since emails can be in multiple categories');
        sections.push('- For each email: extract 7-word max headline that captures the essence');
        sections.push('- Include priority, sender, and timestamp for context');
        sections.push('- Sort by priority within each category');
        sections.push('');

        sections.push('### 4. Communication Patterns');
        sections.push('- **Top Senders**: Identify who sends most emails and their average priority');
        sections.push('  - **CRITICAL**: avgPriority must be a SINGLE value (high, medium, or low) - DO NOT use composite values like "medium-high" or "high-medium"');
        sections.push('  - If sender has mixed priorities, choose the MOST COMMON priority level');
        sections.push('  - Calculate actionable ratio: actionable emails / total emails from sender');
        sections.push('  - Note sender type: automated system, human colleague, executive, external');
        sections.push('  - Provide 1-sentence insight on why this sender matters');
        sections.push('- **Volume Analysis**: CRITICAL - Break down by automated vs. human, internal vs. external');
        sections.push('  - **MUST MATCH ANALYSIS**: Count automated emails by checking senderRelationship="automated" in analysis');
        sections.push('  - **MUST MATCH ANALYSIS**: Count human emails by checking senderRelationship!="automated" in analysis');
        sections.push('  - Verify: automated + human MUST equal totalEmails');
        sections.push('  - If you cannot determine from senderRelationship, check sender names for system indicators (e.g., "noreply@", "notifications@", "CI", "Build")');
        sections.push('- **Response Patterns**: How many emails need urgent vs. eventual vs. no response');
        sections.push('');

        sections.push('### 5. Workload Analysis');
        sections.push('- Estimate total time needed to process all emails (reading + actions)');
        sections.push('  - Reading: ~2-3 minutes per email');
        sections.push('  - Actions: varies by complexity (5-60 minutes)');
        sections.push('  - Meetings: 30-60 minutes typical');
        sections.push('- Identify focus areas: what types of work dominate');
        sections.push('- Analyze peak activity times: when emails arrived');
        sections.push('- Assess workload trend: normal, heavy, light, spike detected');
        sections.push('- Provide complexity assessment based on priority distribution and action requirements');
        sections.push('');

        sections.push('### 6. Key Insights');
        sections.push('Provide 4-6 specific, actionable insights based on ACTUAL patterns in the analysis.');
        sections.push('**CONCISENESS REQUIREMENT**: Each insight must be **maximum 15 words**. Be direct and specific.');
        sections.push('**CRITICAL - NO INTERNAL IDs**: NEVER include internal IDs (1, 2, 3...) in insights. Use email subjects, sender names, or descriptive text instead.');
        sections.push('Use these templates as inspiration, but customize based on what you actually found:');
        sections.push('- **Priority insight**: "🎯 [X] high-priority emails: [specific action/subject]" (15 words max)');
        sections.push('- **Volume insight**: "📊 [X]% from [sender], mostly [type]" (15 words max)');
        sections.push('- **Risk insight**: "⚠️ [Subject] requires [action] by [deadline]" (15 words max)');
        sections.push('- **Opportunity insight**: "💡 Filter [X] [system] emails, save [Y] min daily" (15 words max)');
        sections.push('- **Pattern insight**: "🔍 [Thread] has [X] emails, consider consolidating" (15 words max)');
        sections.push('- **Timing insight**: "⏰ [X] emails [time period], suggests [pattern]" (15 words max)');
        sections.push('- Adapt or skip insights that don\'t apply to the actual data');
        sections.push('');

        sections.push('### 7. Recommendations');
        sections.push('Provide 2-4 actionable recommendations based on patterns:');
        sections.push('- **Urgent**: Address immediate risks or missed deadlines');
        sections.push('- **Efficiency**: Suggest filters, rules, delegation, or batch processing');
        sections.push('- **Communication**: Identify communication gaps or improvement opportunities');
        sections.push('- **Workflow**: Recommend schedule changes, focus time, or process improvements');
        sections.push('');
        sections.push('**CRITICAL - NO INTERNAL IDs**: NEVER include internal IDs (1, 2, 3...) in recommendations. Use email subjects, sender names, or descriptive text instead.');
        sections.push('Each recommendation needs:');
        sections.push('- Clear action-oriented title (max 8 words)');
        sections.push('- **Concise description** (max 25 words) - be direct and specific');
        sections.push('- Impact assessment (high/medium/low)');
        sections.push('- Effort required (low/medium/high)');
        sections.push('');

        sections.push('### 8. Thread Analysis');
        sections.push('- Count active email threads (use ACTUAL subjectGroups from analysis results)');
        sections.push('- Identify most active thread by name and email count from the actual data');
        sections.push('- Flag threads requiring follow-up based on actual priority and last update');
        sections.push('- Provide status for each active thread found in the analysis');
        sections.push('- If no subjectGroups are present, base this on email subjects directly');
        sections.push('');

        sections.push('### 9. Productivity Metrics');
        sections.push('- **Signal-to-noise ratio**: actionable emails / total emails (0.0-1.0)');
        sections.push('- **Actionable density**: percentage of emails requiring action');
        sections.push('- **Automation opportunity**: identify patterns suitable for filters/rules');
        sections.push('- **Prioritization quality**: assess if priorities are well-distributed');
        sections.push('- **Interruption score**: high if many urgent items, low if mostly informational');
        sections.push('- **Focus recommendation**: suggest time blocks based on workload (e.g., "Block 30 minutes for X")');
        sections.push('');

        sections.push('### 10. Notable Senders');
        sections.push('Highlight 3-5 most important senders based on:');
        sections.push('- Email frequency in this batch');
        sections.push('- Average priority of their emails');
        sections.push('- **CRITICAL**: priority must be a SINGLE value (high, medium, or low) - DO NOT use composite values like "medium-high" or "high-medium"');
        sections.push('- If sender has mixed priorities, choose the MOST COMMON priority level');
        sections.push('- Whether action is required');
        sections.push('- Sender relationship (manager, peer, client, system)');
        sections.push('- Trend (are they sending more/less lately)');
        sections.push('- Context: why they matter to the user');
        sections.push('');

        sections.push('## Output Requirements');
        sections.push('');
        sections.push('1. **🚫 NEVER SHOW INTERNAL IDs TO USERS** - Internal IDs (1, 2, 3...) must ONLY appear in `internalId` JSON fields, NEVER in title/description/insight/context or any text the user reads');
        sections.push('2. **🔢 Use ONLY internal IDs (simple numbers)** - DO NOT use complex Outlook IDs (AAMkADZh...), only use the simple internalId numbers from analysis');
        sections.push('3. **Return ONLY the JSON object** - no markdown code blocks, no explanatory text');
        sections.push('4. **All strings must be properly JSON-escaped**');
        sections.push('5. **Be specific and data-driven** - use actual numbers, names, and details from the analysis');
        sections.push('6. **Adapt to actual data** - if the analysis has different categories, priorities, or patterns than the examples, use what\'s actually there');
        sections.push('7. **Prioritize actionability** - every insight should suggest what to do');
        sections.push('8. **Use clear, professional language** - avoid jargon unless necessary');
        sections.push('9. **Be concise but complete** - each field should provide value');
        sections.push('10. **Calculate accurately** - verify all counts and percentages match the analysis results');
        sections.push('11. **Maintain consistency** - ensure data across sections aligns with the actual analysis');
        sections.push('12. **Focus on user impact** - frame insights around how this affects their work');
        sections.push('13. **Use actual names** - no placeholders like "Sender Name" - extract real sender names from analysis');
        sections.push('');

        sections.push('## Internal ID Validation - MANDATORY VERIFICATION');
        sections.push('');
        sections.push('**Before generating your response, you MUST validate internal IDs:**');
        sections.push('1. **Use ONLY internal IDs from the analysis results above** - simple numbers like 1, 2, 3...');
        sections.push('2. **Match email numbers correctly** - If analysis shows internalId: 5, use 5 in your response');
        sections.push('3. **Never use complex IDs** - DO NOT use AAMkADZh... strings, only use the simple numbers');
        sections.push('4. **Never make up IDs** - Only use IDs that exist in the analysis results');
        sections.push('5. **Count and verify** - Your internalIds should be within the range of emails analyzed');
        sections.push('');
        sections.push('**EXAMPLE OF CORRECT INTERNAL ID USAGE:**');
        sections.push('- Analysis has: Email with internalId: 1, Email with internalId: 2');
        sections.push('- Action Plan - Immediate: {"internalId": 1, ...}  ✓ Correct');
        sections.push('- Category Breakdown - Incident: {"internalId": 1, ...}  ✓ Correct (same email, multiple sections is OK)');
        sections.push('- Category Breakdown - Review: {"internalId": 2, ...}  ✓ Correct');
        sections.push('');
        sections.push('**❌ WRONG - THESE WILL BREAK THE SYSTEM:**');
        sections.push('- Using "AAMkADZh...ABC" instead of the internal ID number  ❌ Wrong');
        sections.push('- Using internalId: 999 when max email is 50  ❌ Wrong');
        sections.push('- Using internalId: 1 for multiple DIFFERENT emails  ❌ Wrong');
        sections.push('');

        sections.push('## Quality Checks');
        sections.push('');
        sections.push('Before returning, verify:');
        sections.push('- [ ] **🚫 NO INTERNAL IDs IN TEXT**: No title, description, insight, context, or any user-visible text contains "email 1", "email 2", "ID 3", or any reference to internal IDs');
        sections.push('- [ ] **🔢 INTERNAL IDs**: Every internalId in your response exists in the analysis results as a simple number');
        sections.push('- [ ] **🔢 NO COMPLEX IDs**: You did NOT use AAMkADZh... strings anywhere in your response');
        sections.push('- [ ] **🔢 CORRECT RANGE**: All internal IDs are within the valid range (1 to total email count)');
        sections.push('- [ ] All email counts add up correctly and match the analysis results');
        sections.push('- [ ] Priority distribution exactly matches the priorities assigned in the analysis');
        sections.push('- [ ] Action plan items have valid internalIds from analysis');
        sections.push('- [ ] Time estimates are realistic (not too low or high) based on actual email content');
        sections.push('- [ ] Insights are specific to THIS batch, not generic observations');
        sections.push('- [ ] Recommendations are based on actual patterns found, not hypothetical');
        sections.push('- [ ] Sender analysis includes actual sender names from the analysis results');
        sections.push('- [ ] Thread analysis references actual subject groups if present in analysis');
        sections.push('- [ ] Categories used match the categories assigned in the email analysis');
        sections.push('- [ ] All required JSON fields are present and properly formatted');
        sections.push('- [ ] No placeholder text remains - everything uses actual data from analysis');
        sections.push('- [ ] If analysis shows 0 high-priority emails, dashboard reflects that (don\'t invent data)');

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

