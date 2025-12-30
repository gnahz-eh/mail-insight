Here is an example of "Generate Comprehensive Email Insights Dashboard" response from the LLM, you should update the function getDashboardHtml and make sure use all infomation of the LLM JSON response like below, render them in a comprehensive, statistically significant, and clear HTML dashboard. Remember, the overall goal is make the dashboard like a telemetry to a rocket launch.

Example response from LLM of "Generate Comprehensive Email Insights Dashboard":
```
{
  "summary": {
    "totalEmails": 3,
    "criticalCount": 0,
    "highPriority": 0,
    "mediumPriority": 2,
    "lowPriority": 0,
    "minimalCount": 1,
    "actionableCount": 2,
    "informationalCount": 1,
    "automatedCount": 3,
    "humanCount": 0,
    "avgPriorityScore": 2.33,
    "timeWindowHours": 0.4,
    "keyStatistics": "This batch is dominated by automated CI notifications related to a single PR (2 emails) and one low-relevance approval notice. Two medium-priority CI items require short-term verification or investigation; the approval message is informational unless tied to a stalled release."
  },
  "actionPlan": {
    "immediate": [],
    "shortTerm": [
      {
        "title": "Open PR build results and confirm checks",
        "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAADFYuNAADGbp5CArcQTYC9G6jyvtbwAAXKVCO7AAA=",
        "priority": "medium",
        "estimatedMinutes": 15,
        "deadline": "this week",
        "sender": "Azure DevOps Notifications <azuredevops@microsoft.com>",
        "category": "Build Notification"
      },
      {
        "title": "Investigate canceled precheckin job and re-run if blocking",
        "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAADFYuNAADGbp5CArcQTYC9G6jyvtbwAAXKVCO6AAA=",
        "priority": "medium",
        "estimatedMinutes": 20,
        "deadline": "this week",
        "sender": "Azure DevOps Notifications <azuredevops@microsoft.com>",
        "category": "Build Notification"
      }
    ],
    "longTerm": [
      {
        "title": "Ignore or coordinate on auto-rejected approval",
        "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAAAAAEMAADGbp5CArcQTYC9G6jyvtbwAAXLSEf7AAA=",
        "priority": "minimal",
        "estimatedMinutes": 5,
        "deadline": "when needed",
        "sender": "Approval service system account <apprsvc@microsoft.com>",
        "category": "Information"
      }
    ]
  },
  "categoryBreakdown": {
    "Build Notification": [
      {
        "title": "PR CI check succeeded for your branch",
        "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAADFYuNAADGbp5CArcQTYC9G6jyvtbwAAXKVCO7AAA=",
        "priority": "medium",
        "sender": "Azure DevOps Notifications <azuredevops@microsoft.com>",
        "timestamp": "12/28/2025, 10:22:52 PM"
      },
      {
        "title": "Precheckin Retail CloudTest job canceled for PR",
        "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAADFYuNAADGbp5CArcQTYC9G6jyvtbwAAXKVCO6AAA=",
        "priority": "medium",
        "sender": "Azure DevOps Notifications <azuredevops@microsoft.com>",
        "timestamp": "12/28/2025, 10:19:40 PM"
      }
    ],
    "Information": [
      {
        "title": "Automated approval request auto-rejected due to timeout",
        "emailId": "AAMkADZhNGVjOTQyLWVkYmYtNDI5Ni1hNWIzLTFkOWJiM2E0MDE1NgBGAAAAAABkj3nZnFZpQLqnzwEoVIllBwDGbp5CArcQTYC9G6jyvtbwAAAAAAEMAADGbp5CArcQTYC9G6jyvtbwAAXLSEf7AAA=",
        "priority": "minimal",
        "sender": "Approval service system account <apprsvc@microsoft.com>",
        "timestamp": "12/28/2025, 10:43:22 PM"
      }
    ]
  },
  "communicationPatterns": {
    "topSenders": [
      {
        "name": "Azure DevOps Notifications <azuredevops@microsoft.com>",
        "emailCount": 2,
        "avgPriority": "medium",
        "type": "automated",
        "actionableRatio": 1.0,
        "insight": "Sends CI status for your PR; requires owner verification or re-run when canceled."
      },
      {
        "name": "Approval service system account <apprsvc@microsoft.com>",
        "emailCount": 1,
        "avgPriority": "minimal",
        "type": "automated",
        "actionableRatio": 0.0,
        "insight": "System notice about an auto-rejected approval; informational unless tied to an active release."
      }
    ],
    "communicationVolume": {
      "automated": 3,
      "human": 0,
      "executiveLevel": 0,
      "externalStakeholders": 0
    },
    "responseRequired": {
      "urgent": 0,
      "sameDay": 0,
      "thisWeek": 2,
      "noResponse": 1
    }
  },
  "workloadAnalysis": {
    "totalEstimatedMinutes": 48,
    "urgentTasksMinutes": 0,
    "routineTasksMinutes": 40,
    "readingTimeMinutes": 8,
    "complexity": "low",
    "focusAreas": [
      "CI verification and re-runs",
      "Approval tracking (informational)"
    ],
    "peakActivity": "Evening: 3 emails between 10:19 PM and 10:43 PM",
    "workloadTrend": "Small, clustered burst of automated CI messages; manageable but requires short focused checks."
  },
  "keyInsights": [
    "🎯 Priority insight: Two medium-priority CI messages (both from Azure DevOps) are directly related to your PR and need short-term verification or re-run; no high/critical items present.",
    "📊 Volume insight: 100% of this batch is automated (3/3), with Azure DevOps accounting for 66.7% (2/3) of messages and all actionable items.",
    "⚠️ Risk insight: The canceled precheckin job could block merge if it's a required check; confirm whether the later successful job covers all required gates.",
    "💡 Opportunity insight: All messages are automated—create targeted filters or a rule to surface only failed/canceled CI notifications to reduce noise.",
    "🔍 Pattern insight: Both CI emails reference the same PR/branch (branch contains your username), indicating a single work item that should be handled in one focused session.",
    "⏰ Timing insight: Messages arrived within a 24-minute window late evening—schedule a short review slot now or tomorrow morning to minimize context switching."
  ],
  "recommendations": [
    {
      "type": "urgent",
      "title": "Verify CI results and merge if checks pass",
      "description": "Open the successful build details and confirm all required checks passed. If they have, proceed with merge or notify reviewers to avoid blocking the PR lifecycle.",
      "impact": "high",
      "effort": "low"
    },
    {
      "type": "workflow",
      "title": "Investigate canceled precheckin job",
      "description": "Inspect the canceled CloudTest details to determine if it affected required gates; re-run the job only if it blocks merge or introduces uncertainty.",
      "impact": "medium",
      "effort": "medium"
    },
    {
      "type": "efficiency",
      "title": "Create email rule for CI failure/cancel alerts",
      "description": "Filter Azure DevOps notifications so only canceled/failed checks or PRs you own appear in your primary inbox; route successes to a folder. This reduces interruptions and surfaces only actionable CI items.",
      "impact": "medium",
      "effort": "low"
    }
  ],
  "threadAnalysis": {
    "activeThreads": 2,
    "mostActiveThread": "PR CI Notifications (2 emails)",
    "requiresFollowup": [
      {
        "thread": "PR CI Notifications",
        "status": "awaiting verification of CI results / possible re-run",
        "lastUpdate": "12/28/2025, 10:22:52 PM",
        "emailCount": 2
      },
      {
        "thread": "Approval Service Notices",
        "status": "informational - no immediate action unless tied to active release",
        "lastUpdate": "12/28/2025, 10:43:22 PM",
        "emailCount": 1
      }
    ]
  },
  "productivityMetrics": {
    "signalToNoiseRatio": 0.6666666667,
    "actionableDensity": "66.7% of emails require action",
    "automationOpportunity": "100% automated emails - use filters/rules to surface only failures/cancellations",
    "prioritizationQuality": "Clear distribution: 0 urgent, 2 medium, 1 minimal",
    "interruptionScore": "Low - mostly system notifications that can be batched",
    "focusRecommendation": "Block a 30-minute window to verify CI results and address any re-runs; allocate 5 minutes for approval follow-up if relevant."
  },
  "notableSenders": [
    {
      "name": "Azure DevOps Notifications <azuredevops@microsoft.com>",
      "emailCount": 2,
      "priority": "medium",
      "relationship": "automated",
      "actionRequired": true,
      "trend": "stable",
      "context": "Primary source of actionable CI status for your PR; both messages reference your branch (u/zhe/adjust-az-upload-order)."
    },
    {
      "name": "Approval service system account <apprsvc@microsoft.com>",
      "emailCount": 1,
      "priority": "minimal",
      "relationship": "automated",
      "actionRequired": false,
      "trend": "stable",
      "context": "Automated notice about an auto-rejected approval; ignore unless you recognize a stalled release."
    }
  ]
}
```