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

        sections.push('# Generate Comprehensive Email Insights Dashboard');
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

        sections.push('## Required JSON Structure (Adapt to Actual Data)');
        sections.push('');
        sections.push('**Note**: The following is a template showing all possible fields. Adapt the values, counts, and content based on the ACTUAL analysis results above. If a category has no emails, you can omit it or include it with an empty array. Use actual sender names, actual categories, actual priority distributions from the analysis.');
        sections.push('');
        sections.push('```json');
        sections.push('{');
        sections.push('  "summary": {');
        sections.push('    "totalEmails": 10,');
        sections.push('    "highPriority": 1,');
        sections.push('    "mediumPriority": 1,');
        sections.push('    "lowPriority": 8,');
        sections.push('    "criticalCount": 0,');
        sections.push('    "minimalCount": 8,');
        sections.push('    "actionableCount": 2,');
        sections.push('    "informationalCount": 8,');
        sections.push('    "automatedCount": 9,');
        sections.push('    "humanCount": 1,');
        sections.push('    "avgPriorityScore": 1.5,');
        sections.push('    "timeWindowHours": 24,');
        sections.push('    "keyStatistics": "Brief 2-3 sentence overview highlighting the most important patterns"');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "actionPlan": {');
        sections.push('    "immediate": [');
        sections.push('      {');
        sections.push('        "title": "Clear, actionable task description (7-10 words max)",');
        sections.push('        "emailId": "exact-email-id-from-analysis",');
        sections.push('        "priority": "critical|high",');
        sections.push('        "estimatedMinutes": 15,');
        sections.push('        "deadline": "today|within 2h|by EOD|specific time if known",');
        sections.push('        "sender": "Sender Name",');
        sections.push('        "category": "category-name"');
        sections.push('      }');
        sections.push('    ],');
        sections.push('    "shortTerm": [');
        sections.push('      {');
        sections.push('        "title": "Action needed this week",');
        sections.push('        "emailId": "email-id",');
        sections.push('        "priority": "high|medium",');
        sections.push('        "estimatedMinutes": 30,');
        sections.push('        "deadline": "this week|by Friday",');
        sections.push('        "sender": "Sender Name",');
        sections.push('        "category": "category-name"');
        sections.push('      }');
        sections.push('    ],');
        sections.push('    "longTerm": [');
        sections.push('      {');
        sections.push('        "title": "Future follow-up or reference",');
        sections.push('        "emailId": "email-id",');
        sections.push('        "priority": "medium|low",');
        sections.push('        "estimatedMinutes": 60,');
        sections.push('        "deadline": "next month|when needed",');
        sections.push('        "sender": "Sender Name",');
        sections.push('        "category": "category-name"');
        sections.push('      }');
        sections.push('    ]');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "categoryBreakdown": {');
        sections.push('    "Action Required": [');
        sections.push('      {');
        sections.push('        "title": "7-word max headline summarizing the email",');
        sections.push('        "emailId": "email-id-from-analysis",');
        sections.push('        "priority": "critical|high|medium|low|minimal",');
        sections.push('        "sender": "Sender Name",');
        sections.push('        "timestamp": "datetime-string"');
        sections.push('      }');
        sections.push('    ],');
        sections.push('    "Meeting": [],');
        sections.push('    "Information": [],');
        sections.push('    "Incident": [],');
        sections.push('    "Approval": []');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "communicationPatterns": {');
        sections.push('    "topSenders": [');
        sections.push('      {');
        sections.push('        "name": "Sender Name or System",');
        sections.push('        "emailCount": 5,');
        sections.push('        "avgPriority": "high|medium|low",');
        sections.push('        "type": "automated|human|executive",');
        sections.push('        "actionableRatio": 0.6,');
        sections.push('        "insight": "Why this sender matters (1 sentence)"');
        sections.push('      }');
        sections.push('    ],');
        sections.push('    "communicationVolume": {');
        sections.push('      "automated": 9,');
        sections.push('      "human": 1,');
        sections.push('      "executiveLevel": 0,');
        sections.push('      "externalStakeholders": 0');
        sections.push('    },');
        sections.push('    "responseRequired": {');
        sections.push('      "urgent": 1,');
        sections.push('      "sameDay": 0,');
        sections.push('      "thisWeek": 0,');
        sections.push('      "noResponse": 9');
        sections.push('    }');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "workloadAnalysis": {');
        sections.push('    "totalEstimatedMinutes": 45,');
        sections.push('    "urgentTasksMinutes": 15,');
        sections.push('    "routineTasksMinutes": 30,');
        sections.push('    "readingTimeMinutes": 15,');
        sections.push('    "complexity": "low|medium|high",');
        sections.push('    "focusAreas": ["Incident Response", "Approvals", "Information Review"],');
        sections.push('    "peakActivity": "Morning: 6 emails, Afternoon: 2 emails, Evening: 2 emails",');
        sections.push('    "workloadTrend": "Normal workload; incident spike requires immediate attention"');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "keyInsights": [');
        sections.push('    "🎯 Priority-based insight: What\'s most important and why (be specific)",');
        sections.push('    "📊 Volume insight: Notable patterns in email frequency or sender distribution",');
        sections.push('    "⚠️ Risk insight: Potential issues, missed deadlines, or escalations",');
        sections.push('    "💡 Opportunity insight: Chances to improve efficiency or communication",');
        sections.push('    "🔍 Pattern insight: Recurring themes, threads, or communication styles",');
        sections.push('    "⏰ Timing insight: When emails arrive and what it means for workflow"');
        sections.push('  ],');
        sections.push('  ');
        sections.push('  "recommendations": [');
        sections.push('    {');
        sections.push('      "type": "urgent|efficiency|communication|workflow",');
        sections.push('      "title": "Action-oriented recommendation title",');
        sections.push('      "description": "Detailed explanation of why this matters and how to act on it",');
        sections.push('      "impact": "high|medium|low",');
        sections.push('      "effort": "low|medium|high"');
        sections.push('    }');
        sections.push('  ],');
        sections.push('  ');
        sections.push('  "threadAnalysis": {');
        sections.push('    "activeThreads": 4,');
        sections.push('    "mostActiveThread": "Approval Service Requests (9 emails)",');
        sections.push('    "requiresFollowup": [');
        sections.push('      {');
        sections.push('        "thread": "Incident Notifications",');
        sections.push('        "status": "awaiting action",');
        sections.push('        "lastUpdate": "datetime",');
        sections.push('        "emailCount": 1');
        sections.push('      }');
        sections.push('    ]');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "productivityMetrics": {');
        sections.push('    "signalToNoiseRatio": 0.2,');
        sections.push('    "actionableDensity": "10% of emails require action",');
        sections.push('    "automationOpportunity": "90% automated emails - consider filters or rules",');
        sections.push('    "prioritizationQuality": "Clear separation: 1 urgent, 1 medium, 8 low",');
        sections.push('    "interruptionScore": "Low - mostly system notifications",');
        sections.push('    "focusRecommendation": "Block 15 minutes for incident response; batch-process approvals"');
        sections.push('  },');
        sections.push('  ');
        sections.push('  "notableSenders": [');
        sections.push('    {');
        sections.push('      "name": "Sender Name",');
        sections.push('      "emailCount": 3,');
        sections.push('      "priority": "high|medium|low",');
        sections.push('      "relationship": "manager|peer|client|automated|external",');
        sections.push('      "actionRequired": true,');
        sections.push('      "trend": "increasing|stable|decreasing",');
        sections.push('      "context": "Why this sender is notable (1 sentence)"');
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
        sections.push('');

        sections.push('### 3. Category Breakdown');
        sections.push('- Group emails by their assigned category from analysis');
        sections.push('- Use ACTUAL categories found in the analysis (e.g., Action Required, Meeting, Information, Incident, Approval, Review, Update, etc.)');
        sections.push('- Do NOT create categories that don\'t exist in the analysis');
        sections.push('- For each email: extract 7-word max headline that captures the essence');
        sections.push('- Include priority, sender, and timestamp for context');
        sections.push('- Sort by priority within each category');
        sections.push('');

        sections.push('### 4. Communication Patterns');
        sections.push('- **Top Senders**: Identify who sends most emails and their average priority');
        sections.push('  - Calculate actionable ratio: actionable emails / total emails from sender');
        sections.push('  - Note sender type: automated system, human colleague, executive, external');
        sections.push('  - Provide 1-sentence insight on why this sender matters');
        sections.push('- **Volume Analysis**: Break down by automated vs. human, internal vs. external');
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
        sections.push('Provide 4-6 specific, actionable insights based on ACTUAL patterns in the analysis. Use these templates as inspiration, but customize based on what you actually found:');
        sections.push('- **Priority insight**: "🎯 [X] high-priority emails need attention: [specific details from actual emails]"');
        sections.push('- **Volume insight**: "📊 [X]% of emails are from [actual sender/system name], mostly [actionable/informational]"');
        sections.push('- **Risk insight**: "⚠️ [Specific risk from actual email]: [actual subject] requires [action] by [actual deadline]"');
        sections.push('- **Opportunity insight**: "💡 [X] automated emails from [actual system] could be filtered/delegated to save [Y] minutes daily"');
        sections.push('- **Pattern insight**: "🔍 [Actual thread name] has [X] emails - consider consolidating or creating rule"');
        sections.push('- **Timing insight**: "⏰ [X] emails arrived [actual time period] - suggests [actual pattern/implication]"');
        sections.push('- Adapt or skip insights that don\'t apply to the actual data');
        sections.push('');

        sections.push('### 7. Recommendations');
        sections.push('Provide 2-4 actionable recommendations based on patterns:');
        sections.push('- **Urgent**: Address immediate risks or missed deadlines');
        sections.push('- **Efficiency**: Suggest filters, rules, delegation, or batch processing');
        sections.push('- **Communication**: Identify communication gaps or improvement opportunities');
        sections.push('- **Workflow**: Recommend schedule changes, focus time, or process improvements');
        sections.push('');
        sections.push('Each recommendation needs:');
        sections.push('- Clear action-oriented title');
        sections.push('- Detailed explanation of benefit');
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
        sections.push('- Whether action is required');
        sections.push('- Sender relationship (manager, peer, client, system)');
        sections.push('- Trend (are they sending more/less lately)');
        sections.push('- Context: why they matter to the user');
        sections.push('');

        sections.push('## Output Requirements');
        sections.push('');
        sections.push('1. **Return ONLY the JSON object** - no markdown code blocks, no explanatory text');
        sections.push('2. **All strings must be properly JSON-escaped**');
        sections.push('3. **All email IDs must be EXACT** - copy from the analysis results');
        sections.push('4. **Be specific and data-driven** - use actual numbers, names, and details from the analysis');
        sections.push('5. **Adapt to actual data** - if the analysis has different categories, priorities, or patterns than the examples, use what\'s actually there');
        sections.push('6. **Prioritize actionability** - every insight should suggest what to do');
        sections.push('7. **Use clear, professional language** - avoid jargon unless necessary');
        sections.push('8. **Be concise but complete** - each field should provide value');
        sections.push('9. **Calculate accurately** - verify all counts and percentages match the analysis results');
        sections.push('10. **Maintain consistency** - ensure data across sections aligns with the actual analysis');
        sections.push('11. **Focus on user impact** - frame insights around how this affects their work');
        sections.push('12. **Use actual names** - no placeholders like "Sender Name" - extract real sender names from analysis');
        sections.push('');

        sections.push('## Quality Checks');
        sections.push('');
        sections.push('Before returning, verify:');
        sections.push('- [ ] All email counts add up correctly and match the analysis results');
        sections.push('- [ ] Priority distribution exactly matches the priorities assigned in the analysis');
        sections.push('- [ ] Action plan items have valid emailIds copied exactly from analysis');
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
