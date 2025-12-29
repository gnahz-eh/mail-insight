The response after LLM analysis the fetched mails was like below, now we need to construct a insight view template by function buildInsightsViewPrompt and then generate a UI dashboard. Please help me analyze below response of LLM and enhance the prompt of buildInsightsViewPrompt to generate a Comprehensive, statistically significant, and clear dashboard.

This dashboard should allows users to gain a holistic understanding of their work through their emails and the priorities, action items, summaries, and reasoning results derived from LLM analysis, much like telemetry is to a rocket launch.

## Analysis Results
```json
{
  "emailAnalyses": [
    {
      "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAADFYuNAADGbp5CArcQTYC9G6jyvtbwAAWjnGfhAAA=",
      "subject": "[WW] Sev 3: ID 726733280: [ww] OAB request handler success rate is below threshold in brap284",
      "sender": "IcM Incident Management <becim@microsoft.com>",
      "receivedDateTime": "12/24/2025, 11:52:46 PM",
      "contentSafety": 1,
      "legitimacy": "genuine",
      "recipientRole": "group TO",
      "totalRecipients": 3,
      "senderRelationship": "automated",
      "threadParticipation": "new",
      "personalMentions": "none",
      "actionLanguage": "Acknowledge; Create override rules (Suppression, Correlation, Routing)",
      "urgencyIndicators": "Sev 3; incident; 'below threshold'; timestamped; health check failed",
      "authorityLevel": "system/incident management",
      "historicalContext": "Incident notification referencing health checks and Kusto failures",
      "priorityScore": 4,
      "priority": "high",
      "category": "Action Required",
      "reasoning": "Automated on-call incident notice targeted to on-call alias plus two individuals. Contains explicit remediation actions and incident severity; affects service availability. You're in TO with small group -> shared responsibility. Action needed today by on-call team.",
      "actionItems": [
        "Acknowledge the incident in IcM or health portal",
        "Coordinate or apply override/suppression rules if responsible"
      ],
      "summary": "OAB handler failure — on-call action needed",
      "groupId": "group-1"
    },
    {
      "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAADFYuNAADGbp5CArcQTYC9G6jyvtbwAAWieNzdAAA=",
      "subject": "Microsoft Daily Digest",
      "sender": "Lingna Hou, Satya Nadella, +1 other <noreply_microsoft@engage.mail.microsoft>",
      "receivedDateTime": "12/24/2025, 7:58:23 PM",
      "contentSafety": 1,
      "legitimacy": "genuine",
      "recipientRole": "sole TO",
      "totalRecipients": 1,
      "senderRelationship": "automated",
      "threadParticipation": "new",
      "personalMentions": "none",
      "actionLanguage": "read; review new posts",
      "urgencyIndicators": "none; periodic digest",
      "authorityLevel": "executive/leadership (automated distribution)",
      "historicalContext": "regular company digest; no thread history",
      "priorityScore": 3,
      "priority": "medium",
      "category": "Information",
      "reasoning": "Sole recipient increases visibility, but content is an executive newsletter/digest (automated) — capped at medium per policy. No direct requests or deadlines for you.",
      "actionItems": [
        "Scan headlines for items relevant to your work",
        "Save or ignore unneeded posts"
      ],
      "summary": "Daily Microsoft news digest for you",
      "groupId": "group-3"
    },
    {
      "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAAAAAEMAADGbp5CArcQTYC9G6jyvtbwAAWh-saqAAA=",
      "subject": "上海园区: 元旦假期设施服务安排 Shanghai Campus: Facilities and services arrangements during New Year's Day - January 1 to January 3, 2026",
      "sender": "Shanghai Zizhu RE&F Communication <sh-zizhu@microsoft.com>",
      "receivedDateTime": "12/24/2025, 6:23:19 PM",
      "contentSafety": 1,
      "legitimacy": "genuine",
      "recipientRole": "group TO",
      "totalRecipients": 500,
      "senderRelationship": "automated",
      "threadParticipation": "new",
      "personalMentions": "none",
      "actionLanguage": "Plan ahead; note service suspensions",
      "urgencyIndicators": "specific dates (Jan 1–3) for holiday period",
      "authorityLevel": "facilities/administration",
      "historicalContext": "Facility schedule announcement for upcoming holiday",
      "priorityScore": 2,
      "priority": "low",
      "category": "Information",
      "reasoning": "Mass facilities notice; informational for planning. Not specific to your tasks. No immediate action required unless you need on-site facilities during those dates.",
      "actionItems": [
        "Adjust on-site plans if needed for Jan 1–3",
        "Note resume date Jan 4 for services"
      ],
      "summary": "Shanghai campus holiday facilities schedule",
      "groupId": "group-4"
    },
    {
      "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAAAAAEMAADGbp5CArcQTYC9G6jyvtbwAAWeMtrNAAA=",
      "subject": "Approval Service Request Rejected - ProvisioningService-Prod",
      "sender": "Approval service system account <apprsvc@microsoft.com>",
      "receivedDateTime": "12/24/2025, 9:14:00 AM",
      "contentSafety": 1,
      "legitimacy": "genuine",
      "recipientRole": "not addressed",
      "totalRecipients": 3,
      "senderRelationship": "automated",
      "threadParticipation": "not participated",
      "personalMentions": "none",
      "actionLanguage": "informational about rejection; suggests re-trigger if linked to active release",
      "urgencyIndicators": "timing out/allowed approval time exceeded (time-sensitive for release owners)",
      "authorityLevel": "system/operations",
      "historicalContext": "part of approval workflow; indicates a stalled approval",
      "priorityScore": 1,
      "priority": "minimal",
      "category": "Information",
      "reasoning": "Automated approval rejection sent to Purview engineering groups; you're not addressed. System notification only; no action expected from you.",
      "actionItems": [
        "No action unless you own the linked release",
        "If owner, re-trigger approval per docs"
      ],
      "summary": "Approval request auto-rejected — informational",
      "groupId": "group-2"
    },
    {
      "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAAAAAEMAADGbp5CArcQTYC9G6jyvtbwAAWbXXamAAA=",
      "subject": "Approval Service Request Approved",
      "sender": "Approval service system account <apprsvc@microsoft.com>",
      "receivedDateTime": "12/24/2025, 6:04:40 AM",
      "contentSafety": 1,
      "legitimacy": "genuine",
      "recipientRole": "not addressed",
      "totalRecipients": 2,
      "senderRelationship": "automated",
      "threadParticipation": "not participated",
      "personalMentions": "none",
      "actionLanguage": "informational: approved by SUMISRA@ame.gbl",
      "urgencyIndicators": "none; confirms approval",
      "authorityLevel": "system/operations",
      "historicalContext": "part of approval workflow (approval confirmation)",
      "priorityScore": 1,
      "priority": "minimal",
      "category": "Information",
      "reasoning": "Automated approval confirmation to Purview groups; not addressed to you and no action required.",
      "actionItems": [
        "No action unless you track this approval",
        "Log or archive for records if relevant"
      ],
      "summary": "Approval confirmed for Purview request",
      "groupId": "group-2"
    },
    {
      "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAAAAAEMAADGbp5CArcQTYC9G6jyvtbwAAWbXXalAAA=",
      "subject": "Approval Service Request Approved",
      "sender": "Approval service system account <apprsvc@microsoft.com>",
      "receivedDateTime": "12/24/2025, 6:04:35 AM",
      "contentSafety": 1,
      "legitimacy": "genuine",
      "recipientRole": "not addressed",
      "totalRecipients": 2,
      "senderRelationship": "automated",
      "threadParticipation": "not participated",
      "personalMentions": "none",
      "actionLanguage": "informational: approval recorded",
      "urgencyIndicators": "none",
      "authorityLevel": "system/operations",
      "historicalContext": "continuation of approval workflow",
      "priorityScore": 1,
      "priority": "minimal",
      "category": "Information",
      "reasoning": "Automated system approval message; not directed to you and not actionable.",
      "actionItems": [
        "No action required",
        "Monitor if you are a stakeholder"
      ],
      "summary": "Another approval confirmation (Purview)",
      "groupId": "group-2"
    },
    {
      "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAAAAAEMAADGbp5CArcQTYC9G6jyvtbwAAWYY37UAAA=",
      "subject": "Approval Service Request Pending",
      "sender": "Approval service system account <apprsvc@microsoft.com>",
      "receivedDateTime": "12/24/2025, 5:02:12 AM",
      "contentSafety": 1,
      "legitimacy": "genuine",
      "recipientRole": "not addressed",
      "totalRecipients": 2,
      "senderRelationship": "automated",
      "threadParticipation": "not participated",
      "personalMentions": "none",
      "actionLanguage": "approval requested (pending)",
      "urgencyIndicators": "pending state implies time sensitivity for approvers",
      "authorityLevel": "system/operations",
      "historicalContext": "approval workflow started; follow-up expected from approvers",
      "priorityScore": 1,
      "priority": "minimal",
      "category": "Action Required",
      "reasoning": "Pending approval notification sent to Purview approvers; you're not addressed. Action only for approvers; otherwise informational.",
      "actionItems": [
        "If you are an approver, review the request",
        "Otherwise, ignore or archive"
      ],
      "summary": "Pending approval notice for Purview",
      "groupId": "group-2"
    },
    {
      "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAAAAAEMAADGbp5CArcQTYC9G6jyvtbwAAWYY37TAAA=",
      "subject": "Approval Service Request Pending",
      "sender": "Approval service system account <apprsvc@microsoft.com>",
      "receivedDateTime": "12/24/2025, 5:01:25 AM",
      "contentSafety": 1,
      "legitimacy": "genuine",
      "recipientRole": "not addressed",
      "totalRecipients": 2,
      "senderRelationship": "automated",
      "threadParticipation": "not participated",
      "personalMentions": "none",
      "actionLanguage": "approval requested (pending)",
      "urgencyIndicators": "pending state",
      "authorityLevel": "system/operations",
      "historicalContext": "part of same approval batch/thread",
      "priorityScore": 1,
      "priority": "minimal",
      "category": "Action Required",
      "reasoning": "System-generated pending approval; not directed at you. Low priority unless you are listed as approver.",
      "actionItems": [
        "Approve if assigned",
        "Ignore if not relevant"
      ],
      "summary": "Pending approval notification (Purview)",
      "groupId": "group-2"
    },
    {
      "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAAAAAEMAADGbp5CArcQTYC9G6jyvtbwAAWYY37SAAA=",
      "subject": "Approval Service Request Approved",
      "sender": "Approval service system account <apprsvc@microsoft.com>",
      "receivedDateTime": "12/24/2025, 3:10:16 AM",
      "contentSafety": 1,
      "legitimacy": "genuine",
      "recipientRole": "not addressed",
      "totalRecipients": 2,
      "senderRelationship": "automated",
      "threadParticipation": "not participated",
      "personalMentions": "none",
      "actionLanguage": "informational: approval completed",
      "urgencyIndicators": "none",
      "authorityLevel": "system/operations",
      "historicalContext": "continuation/confirmation in approval workflow",
      "priorityScore": 1,
      "priority": "minimal",
      "category": "Information",
      "reasoning": "Automated approval confirmation for Purview recipients; not relevant to your immediate tasks.",
      "actionItems": [
        "No action unless you track this approval",
        "Archive if not relevant"
      ],
      "summary": "Purview approval completed — informational",
      "groupId": "group-2"
    },
    {
      "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAAAAAEMAADGbp5CArcQTYC9G6jyvtbwAAWYY37RAAA=",
      "subject": "Approval Service Request Approved",
      "sender": "Approval service system account <apprsvc@microsoft.com>",
      "receivedDateTime": "12/24/2025, 3:10:01 AM",
      "contentSafety": 1,
      "legitimacy": "genuine",
      "recipientRole": "not addressed",
      "totalRecipients": 2,
      "senderRelationship": "automated",
      "threadParticipation": "not participated",
      "personalMentions": "none",
      "actionLanguage": "informational: approval recorded",
      "urgencyIndicators": "none",
      "authorityLevel": "system/operations",
      "historicalContext": "part of same approval thread",
      "priorityScore": 1,
      "priority": "minimal",
      "category": "Information",
      "reasoning": "Automated approval message; not addressed to you and no action required.",
      "actionItems": [
        "No action required",
        "Retain for audit if relevant"
      ],
      "summary": "Approval confirmation (Purview service)",
      "groupId": "group-2"
    }
  ],
  "subjectGroups": [
    {
      "groupId": "group-1",
      "groupTitle": "Incident Notifications",
      "subjects": [
        "[WW] Sev 3: ID 726733280: [ww] OAB request handler success rate is below threshold in brap284"
      ]
    },
    {
      "groupId": "group-2",
      "groupTitle": "Approval Service Requests",
      "subjects": [
        "Approval Service Request Rejected - ProvisioningService-Prod",
        "Approval Service Request Approved",
        "Approval Service Request Pending",
        "Approval Service Request Approved",
        "Approval Service Request Approved",
        "Approval Service Request Pending",
        "Approval Service Request Pending",
        "Approval Service Request Approved",
        "Approval Service Request Approved"
      ]
    },
    {
      "groupId": "group-3",
      "groupTitle": "Company Digest",
      "subjects": [
        "Microsoft Daily Digest"
      ]
    },
    {
      "groupId": "group-4",
      "groupTitle": "Campus Facilities Notices",
      "subjects": [
        "上海园区: 元旦假期设施服务安排 Shanghai Campus: Facilities and services arrangements during New Year's Day - January 1 to January 3, 2026"
      ]
    }
  ],
  "overallInsights": "Batch dominated by automated approval notifications; one actionable incident for on-call; two informational company/facility messages."
}
```