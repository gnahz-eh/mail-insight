import * as vscode from 'vscode';
import { Email, EmailInsights, EmailAnalysisResult } from '../types';
import { SidebarViewProvider } from './sidebarViewProvider';

export class DashboardViewProvider {
    private panel: vscode.WebviewPanel | undefined;
    private sidebarProvider: SidebarViewProvider | undefined;

    constructor(private readonly extensionUri: vscode.Uri) {}

    public setSidebarProvider(provider: SidebarViewProvider) {
        this.sidebarProvider = provider;
    }

    public show(insights: EmailInsights, emails: Email[]) {
        if (this.panel) {
            this.panel.reveal(vscode.ViewColumn.Two);
            this.updateContent(insights, emails);
            return;
        }

        this.panel = vscode.window.createWebviewPanel(
            'mailInsightsDashboard',
            'Email Analysis Dashboard',
            vscode.ViewColumn.Two,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        this.panel.webview.html = this.getDashboardHtml();
        
        // Send data via postMessage (safer than embedding in HTML)
        const dataToSend = {
            command: 'loadData',
            insights: {
                ...insights,
                categories: insights.categories instanceof Map 
                    ? Object.fromEntries(insights.categories) 
                    : insights.categories
            }
        };
        
        console.log('Sending data to webview:', {
            insightsKeys: Object.keys(dataToSend.insights),
            hasActionPlan: !!dataToSend.insights.actionPlan,
            hasCategoryBreakdown: !!dataToSend.insights.categoryBreakdown
        });
        
        setTimeout(() => {
            if (this.panel) {
                this.panel.webview.postMessage(dataToSend);
                console.log('postMessage sent');
            }
        }, 500);
        
        // Handle messages from the webview
        this.panel.webview.onDidReceiveMessage(
            async (message: any) => {
                switch (message.command) {
                    case 'openEmail':
                        vscode.window.showInformationMessage(`Open email: ${message.emailId}`);
                        break;
                    case 'filterByActionPlan':
                        if (this.sidebarProvider) {
                            this.sidebarProvider.filterByActionPlan(message.category, message.emailIds);
                        }
                        break;
                    case 'filterByCategory':
                        if (this.sidebarProvider) {
                            this.sidebarProvider.filterByCategory(message.category, message.emailIds);
                        }
                        break;
                    case 'clearFilter':
                        if (this.sidebarProvider) {
                            this.sidebarProvider.clearFilter();
                        }
                        break;
                }
            },
            undefined
        );

        this.panel.onDidDispose(() => {
            this.panel = undefined;
        });
    }

    private updateContent(insights: EmailInsights, emails: Email[]) {
        if (this.panel) {
            this.panel.webview.postMessage({
                command: 'loadData',
                insights: {
                    ...insights,
                    categories: insights.categories instanceof Map 
                        ? Object.fromEntries(insights.categories) 
                        : insights.categories
                }
            });
        }
    }

    private getDashboardHtml(): string {
        return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Email Insights Dashboard</title>
  <style>
    :root {
      /* VS Code theme colors */
      --bg: var(--vscode-editor-background);
      --card: var(--vscode-sideBar-background);
      --muted: var(--vscode-descriptionForeground);
      --text: var(--vscode-editor-foreground);
      --accent: var(--vscode-textLink-foreground);
      --accent-2: var(--vscode-button-background);
      --success: #3ecf8e;
      --warning: #ffb020;
      --danger: #ff5a5f;
      --chip: var(--vscode-input-background);
      /* Priority colors - keep consistent for data visualization */
      --critical: #ff0000;
      --high: #ff6600;
      --medium: #ffd700;
      --low: #7cb342;
      --minimal: #64b5f6;
      /* Derived colors with fallbacks */
      --border: var(--vscode-panel-border);
      --hover: var(--vscode-list-hoverBackground);
    }
    * { box-sizing: border-box; }
    body { margin:0; font-family: var(--vscode-font-family), system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; background: var(--bg); color: var(--text); font-size: var(--vscode-font-size); }
    header { display:flex; align-items:center; justify-content:space-between; padding:16px 24px; border-bottom:1px solid var(--border); position:sticky; top:0; background: var(--vscode-editor-background); backdrop-filter: blur(6px); z-index:10; }
    .brand { display:flex; align-items:center; gap:12px; }
    .logo { width:36px; height:36px; border-radius:10px; background: linear-gradient(135deg, var(--accent), var(--accent-2)); display:flex; align-items:center; justify-content:center; font-weight:700; color:white; box-shadow:0 6px 20px rgba(78,156,255,.3); }
    .title { font-size:18px; font-weight:700; color: var(--text); }
    .subtitle { font-size:12px; color:var(--muted); }
    nav.tabs { display:flex; gap:6px; }
    .tab-btn { background:transparent; color:var(--muted); border:1px solid var(--border); padding:8px 12px; border-radius:10px; cursor:pointer; }
    .tab-btn.active { color:var(--text); border-color:var(--accent); background:var(--vscode-list-activeSelectionBackground); }
    main { padding:20px; max-width:1400px; margin:0 auto; }
    .grid { display:grid; grid-template-columns: repeat(12, 1fr); gap:16px; }
    .card { background:var(--card); border:1px solid var(--border); border-radius:16px; padding:16px; box-shadow:0 4px 12px rgba(0,0,0,.1); }
    .card h2 { margin:0 0 12px; font-size:18px; font-weight:600; text-transform:uppercase; letter-spacing:0.8px; color: var(--text); }
    .card h3 { margin:0 0 8px; font-size:14px; font-weight:600; color:var(--muted); text-transform:uppercase; letter-spacing:0.5px; }
    .hero-metrics { display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:12px; margin-bottom:16px; }
    .metric-card { background:var(--vscode-input-background); border:1px solid var(--border); border-radius:10px; padding:12px; text-align:center; }
    .metric-value { font-size:28px; font-weight:700; margin-bottom:4px; color: var(--text); }
    .metric-label { font-size:11px; color:var(--muted); text-transform:uppercase; letter-spacing:0.5px; }
    .metric-card.critical .metric-value { color:var(--critical); }
    .metric-card.high .metric-value { color:var(--high); }
    .metric-card.medium .metric-value { color:var(--medium); }
    .metric-card.low .metric-value { color:var(--low); }
    .metric-card.minimal .metric-value { color:var(--minimal); }
    .metric-card.accent .metric-value { color:var(--accent); }
    .metric-card.success .metric-value { color:var(--success); }
    .charts { display:grid; grid-template-columns: repeat(12, 1fr); gap:16px; }
    .chart-card { background:var(--vscode-input-background); border:1px solid var(--border); border-radius:12px; padding:12px; }
    canvas { width:100%; height:200px; }
    .section { display:none; }
    .section.active { display:block; }
    .btn { background:var(--vscode-button-secondaryBackground); color:var(--vscode-button-secondaryForeground); border:1px solid var(--border); padding:6px 12px; border-radius:8px; cursor:pointer; font-size:13px; }
    .btn:hover { background:var(--vscode-button-secondaryHoverBackground); }
    .btn.primary { background:var(--accent); color:var(--vscode-button-foreground); border-color:var(--accent); }
    .btn.small { padding:4px 8px; font-size:11px; }
    .stat-row { display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid var(--border); }
    .stat-row:last-child { border-bottom:none; }
    .stat-label { color:var(--muted); font-size:13px; }
    .stat-value { font-weight:600; color:var(--text); }
    .progress-bar { width:100%; height:6px; background:var(--vscode-input-background); border-radius:3px; overflow:hidden; margin-top:4px; }
    .progress-fill { height:100%; background:var(--accent); transition:width 0.3s; }
    .badge { display:inline-block; padding:3px 8px; border-radius:6px; font-size:10px; font-weight:600; text-transform:uppercase; letter-spacing:0.5px; }
    .badge.critical { background:var(--critical); color:white; }
    .badge.high { background:var(--high); color:var(--vscode-editor-background); }
    .badge.medium { background:var(--medium); color:var(--vscode-editor-background); }
    .badge.low { background:var(--low); color:var(--vscode-editor-background); }
    .badge.minimal { background:var(--minimal); color:var(--text); }
    .action-category-btn { display:flex; align-items:center; gap:12px; width:100%; padding:10px 12px; background:var(--vscode-input-background); border:1px solid var(--border); border-radius:6px; cursor:pointer; transition:all 0.2s; margin-bottom:6px; font-size:13px; }
    .action-category-btn:hover { background:var(--hover); border-color:var(--accent); transform:translateX(4px); }
    .category-breakdown-btn { display:flex; align-items:center; gap:10px; width:100%; padding:8px 10px; background:var(--vscode-input-background); border:1px solid var(--border); border-radius:6px; cursor:pointer; transition:all 0.2s; margin-bottom:6px; font-size:13px; }
    .category-breakdown-btn:hover { background:var(--hover); border-color:var(--accent); }
    .badge.impact-high { background:var(--danger); color:white; }
    .badge.impact-medium { background:var(--warning); color:var(--vscode-editor-background); }
    .badge.impact-low { background:var(--vscode-input-background); color:var(--text); }
    .badge.effort-low { background:var(--success); color:var(--vscode-editor-background); }
    .badge.effort-medium { background:var(--warning); color:var(--vscode-editor-background); }
    .badge.effort-high { background:var(--danger); color:white; }
    .suggestion-item { padding:12px; border-left:3px solid var(--accent); background:var(--vscode-input-background); border-radius:8px; margin-bottom:12px; }
    .suggestion-item.insight { border-left-color:var(--accent-2); }
    .suggestion-item.action { border-left-color:var(--accent); }
    .suggestion-item.recommendation { border-left-color:var(--success); }
    .suggestion-item .rule-title { font-weight:600; margin-bottom:6px; color:var(--accent); display:flex; align-items:center; gap:8px; }
    .suggestion-item .rule-desc { color:var(--muted); font-size:13px; line-height:1.5; }
    .suggestion-item .rule-impact { margin-top:6px; font-size:12px; color:var(--success); }
    .action-category { margin-bottom:12px; }
    .action-category-header { display:flex; align-items:center; gap:10px; padding:12px; background:var(--vscode-input-background); border-radius:8px; cursor:pointer; transition:background 0.2s; }
    .action-category-header:hover { background:var(--hover); }
    .action-category-icon { font-size:18px; }
    .action-category-title { flex:1; font-weight:600; color:var(--text); }
    .action-category-toggle { color:var(--muted); font-size:12px; }
    .action-category-list { margin-top:8px; padding-left:12px; }
    .action-email-item { padding:10px; background:var(--vscode-editor-background); border-left:3px solid var(--accent); border-radius:6px; margin-bottom:8px; }
    .action-email-subject { font-weight:500; color:var(--text); margin-bottom:4px; }
    .action-email-meta { font-size:11px; color:var(--muted); display:flex; gap:12px; flex-wrap:wrap; margin-top:4px; }
    .action-email-sender { font-size:12px; color:var(--muted); }
    .sender-card { background:var(--vscode-input-background); border-radius:8px; padding:12px; margin-bottom:10px; }
    .sender-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; }
    .sender-name { font-weight:600; color:var(--text); font-size:14px; }
    .sender-count { color:var(--accent); font-weight:700; }
    .sender-meta { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:6px; }
    .sender-insight { font-size:12px; color:var(--muted); line-height:1.4; }
    .thread-item { background:var(--vscode-input-background); border-radius:8px; padding:12px; margin-bottom:10px; border-left:3px solid var(--accent); }
    .thread-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; }
    .thread-title { font-weight:600; color:var(--text); }
    .thread-status { font-size:12px; padding:4px 8px; background:var(--vscode-editor-background); border-radius:6px; color:var(--muted); }
    .insight-item { padding:10px 12px; background:var(--vscode-input-background); border-radius:8px; margin-bottom:8px; font-size:13px; line-height:1.6; border-left:2px solid var(--accent); }
    .mini-bar-chart { position:relative; height:24px; background:var(--vscode-editor-background); border-radius:4px; overflow:hidden; }
    .mini-bar-fill { height:100%; float:left; transition:width 0.3s; }
    .mini-bar-fill.critical { background:var(--critical); }
    .mini-bar-fill.high { background:var(--high); }
    .mini-bar-fill.medium { background:var(--medium); }
    .mini-bar-fill.low { background:var(--low); }
    .mini-bar-fill.minimal { background:var(--minimal); }
    .mini-bar-value { position:absolute; right:8px; top:50%; transform:translateY(-50%); font-weight:700; font-size:14px; color:var(--text); }
    .priority-progress-bar { width:100%; height:8px; background:var(--vscode-editor-background); border-radius:4px; overflow:hidden; margin:6px 0; }
    .priority-progress-fill { height:100%; background:linear-gradient(90deg, var(--low), var(--medium), var(--high), var(--critical)); transition:width 0.3s; }
    .metric-label[title] { cursor:help; border-bottom:1px dotted var(--muted); }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <div class="logo">📊</div>
      <div>
        <div class="title">Email Intelligence Telemetry</div>
        <div class="subtitle" id="headerSubtitle">Analysis Dashboard</div>
      </div>
    </div>

  </header>

  <main>
    <section id="dashboard" class="section active">
      <!-- Telemetry Overview -->
      <div class="card" style="margin-bottom:24px; background:var(--vscode-sideBar-background); border:1px solid var(--border);">
        <h3>📈 Telemetry Overview</h3>
        <p id="keyStatistics" style="margin:0; color:var(--text); line-height:1.6;"></p>
      </div>

      <!-- Hero Metrics -->
      <div id="heroMetrics" class="hero-metrics"></div>

      <!-- Overview Charts -->
      <div class="grid" style="margin-bottom:24px;">
        <div class="card" style="grid-column: span 4;">
          <h3 style="margin:0 0 12px; font-size:12px; color:var(--muted); text-transform:uppercase;">⏱️ Action Timeline</h3>
          <div id="actionTimelineChart"></div>
        </div>

        <div class="card" style="grid-column: span 4;">
          <h3 style="margin:0 0 12px; font-size:12px; color:var(--muted); text-transform:uppercase;">⏳ Workload Distribution</h3>
          <div id="workloadChart"></div>
        </div>

        <div class="card" style="grid-column: span 4;">
          <h3 style="margin:0 0 12px; font-size:12px; color:var(--muted); text-transform:uppercase;">📡 Communication Source</h3>
          <div id="communicationChart"></div>
        </div>
      </div>

      <!-- Action Plan & Category Breakdown -->
      <div class="grid" style="margin-bottom:24px;">
        <!-- Action Plan Section -->
        <div class="card" style="grid-column: span 6; padding: 16px;">
          <h3 style="margin: 0 0 8px 0; font-size: 14px; font-weight: 600;">⚡ Action Plan</h3>
          <p style="color:var(--muted); font-size:12px; margin:0 0 12px;">Tasks organized by urgency</p>
          <div id="actionPlanContent"></div>
        </div>

        <div class="card" style="grid-column: span 6; padding: 16px;">
          <h3 style="margin: 0 0 8px 0; font-size: 14px; font-weight: 600;">📂 Category Breakdown</h3>
          <p style="color:var(--muted); font-size:12px; margin:0 0 12px;">Emails by type</p>
          <div id="categoryBreakdownContent"></div>
        </div>
      </div>

      <div class="grid">
        <!-- Workload & Productivity Section -->
        <div class="card" style="grid-column: span 6;">
          <h2>💼 Workload Analysis</h2>
          <div id="workloadAnalysisContent"></div>
        </div>

        <div class="card" style="grid-column: span 6;">
          <h2>📊 Productivity Metrics</h2>
          <div id="productivityMetricsContent"></div>
        </div>

        <!-- Communication Intelligence Section -->
        <div class="card" style="grid-column: span 12;">
          <h2>📡 Communication Intelligence</h2>
          <p style="color:var(--muted); font-size:13px; margin:0 0 16px;">Key correspondents and communication patterns</p>
          <div id="communicationIntelligenceContent"></div>
        </div>

        <!-- Thread & Category Analysis Section -->
        <div class="card" style="grid-column: span 12;">
          <h2>🧵 Active Threads</h2>
          <div id="threadAnalysisContent"></div>
        </div>

        <!-- Insights & Recommendations Section -->
        <div class="card" style="grid-column: span 6;">
          <h2>🔍 Key Insights</h2>
          <p style="color:var(--muted); font-size:13px; margin:0 0 16px;">Data-driven observations from email analysis</p>
          <div id="keyInsightsContent"></div>
        </div>

        <div class="card" style="grid-column: span 6;">
          <h2>💡 Recommendations</h2>
          <p style="color:var(--muted); font-size:13px; margin:0 0 16px;">Actionable suggestions to improve workflow</p>
          <div id="recommendationsContent"></div>
        </div>
      </div>
    </section>
  </main>

  <script>
    (function() {
      const vscode = acquireVsCodeApi();
      let insights;
      
      // Listen for data from extension
      window.addEventListener('message', event => {
        const message = event.data;
        if (message.command === 'loadData') {
          insights = message.insights;
          console.log('Received insights:', insights);
          renderDashboard();
        }
      });

      // Add resize handler for charts
      let resizeTimeout;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
          if (insights) {
            renderCharts();
          }
        }, 250);
      });

      // Add click handler to clear filters when clicking outside action buttons
      document.addEventListener('click', (event) => {
        const target = event.target;
        // Check if click is on action/category button or within one
        const isFilterButton = target.closest('.action-category-btn') || target.closest('.category-breakdown-btn');
        if (!isFilterButton) {
          // Click was outside filter buttons, clear the filter
          vscode.postMessage({ command: 'clearFilter' });
        }
      });

      function renderDashboard() {
        if (!insights) return;
        renderHeroMetrics();
        renderKeyStatistics();
        renderCharts();
        renderActionPlan();
        renderWorkloadAnalysis();
        renderCommunicationIntelligence();
        renderThreadAnalysis();
        renderCategoryBreakdown();
        renderKeyInsights();
        renderRecommendations();
        renderProductivityMetrics();
      }

      function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
      }

      function renderHeroMetrics() {
        const container = document.getElementById('heroMetrics');
        if (!container) return;

        // Extract values - check both top level and summary object
        const totalEmails = insights.totalEmails || insights.summary?.totalEmails || 0;
        const criticalCount = insights.criticalCount || insights.summary?.criticalCount || 0;
        const highPriority = insights.highPriority || insights.summary?.highPriority || 0;
        const mediumPriority = insights.mediumPriority || insights.summary?.mediumPriority || 0;
        const lowPriority = insights.lowPriority || insights.summary?.lowPriority || 0;
        const minimalCount = insights.minimalCount || insights.summary?.minimalCount || 0;
        const actionableCount = insights.actionableCount || insights.summary?.actionableCount || 0;
        const automatedCount = insights.automatedCount || insights.summary?.automatedCount || 0;
        const avgPriorityScore = insights.avgPriorityScore || insights.summary?.avgPriorityScore;
        const timeWindowHours = insights.timeWindowHours || insights.summary?.timeWindowHours;

        const timeWindow = timeWindowHours ? 
          (timeWindowHours < 1 ? (timeWindowHours * 60).toFixed(0) + ' min' :
           timeWindowHours < 24 ? timeWindowHours.toFixed(1) + ' hrs' :
           (timeWindowHours / 24).toFixed(1) + ' days') : 'N/A';

        const automationPercent = totalEmails ? 
          ((automatedCount || 0) / totalEmails * 100).toFixed(0) : 0;

        const maxPriority = Math.max(criticalCount, highPriority, mediumPriority, lowPriority, minimalCount, 1);

        container.innerHTML = \`
          <div class="metric-card">
            <div class="metric-value">\${totalEmails}</div>
            <div class="metric-label">Total Emails</div>
          </div>
          <div class="metric-card" style="grid-column: span 2;">
            <div class="metric-label" style="margin-bottom:12px; text-align:center;">Priority Distribution</div>
            <div style="display:flex; flex-direction:column; gap:6px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:11px; color:var(--critical); font-weight:600; min-width:60px;">CRITICAL</span>
                <div style="flex:1; height:20px; background:var(--vscode-editor-background); border-radius:4px; overflow:hidden; position:relative;">
                  <div style="height:100%; background:var(--critical); width:\${(criticalCount / maxPriority * 100).toFixed(0)}%; transition:width 0.3s;"></div>
                  <span style="position:absolute; right:6px; top:50%; transform:translateY(-50%); font-size:12px; font-weight:700; color:var(--text);">\${criticalCount}</span>
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:11px; color:var(--high); font-weight:600; min-width:60px;">HIGH</span>
                <div style="flex:1; height:20px; background:var(--vscode-editor-background); border-radius:4px; overflow:hidden; position:relative;">
                  <div style="height:100%; background:var(--high); width:\${(highPriority / maxPriority * 100).toFixed(0)}%; transition:width 0.3s;"></div>
                  <span style="position:absolute; right:6px; top:50%; transform:translateY(-50%); font-size:12px; font-weight:700; color:var(--text);">\${highPriority}</span>
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:11px; color:var(--medium); font-weight:600; min-width:60px;">MEDIUM</span>
                <div style="flex:1; height:20px; background:var(--vscode-editor-background); border-radius:4px; overflow:hidden; position:relative;">
                  <div style="height:100%; background:var(--medium); width:\${(mediumPriority / maxPriority * 100).toFixed(0)}%; transition:width 0.3s;"></div>
                  <span style="position:absolute; right:6px; top:50%; transform:translateY(-50%); font-size:12px; font-weight:700; color:var(--text);">\${mediumPriority}</span>
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:11px; color:var(--low); font-weight:600; min-width:60px;">LOW</span>
                <div style="flex:1; height:20px; background:var(--vscode-editor-background); border-radius:4px; overflow:hidden; position:relative;">
                  <div style="height:100%; background:var(--low); width:\${(lowPriority / maxPriority * 100).toFixed(0)}%; transition:width 0.3s;"></div>
                  <span style="position:absolute; right:6px; top:50%; transform:translateY(-50%); font-size:12px; font-weight:700; color:var(--text);">\${lowPriority}</span>
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:11px; color:var(--minimal); font-weight:600; min-width:60px;">MINIMAL</span>
                <div style="flex:1; height:20px; background:var(--vscode-editor-background); border-radius:4px; overflow:hidden; position:relative;">
                  <div style="height:100%; background:var(--minimal); width:\${(minimalCount / maxPriority * 100).toFixed(0)}%; transition:width 0.3s;"></div>
                  <span style="position:absolute; right:6px; top:50%; transform:translateY(-50%); font-size:12px; font-weight:700; color:var(--text);">\${minimalCount}</span>
                </div>
              </div>
            </div>
          </div>
          <div class="metric-card accent">
            <div class="metric-label" style="margin-bottom:8px;">Avg Priority Score</div>
            <div style="font-size:11px; color:var(--muted); margin-bottom:4px;">Range: 1.0 (Min) - 5.0 (Max)</div>
            <div class="priority-progress-bar">
              <div class="priority-progress-fill" style="width: \${avgPriorityScore ? ((avgPriorityScore - 1) / 4 * 100).toFixed(0) : 0}%;"></div>
            </div>
            <div class="metric-value" style="font-size:20px;">\${avgPriorityScore ? avgPriorityScore.toFixed(1) : 'N/A'}</div>
          </div>
          <div class="metric-card success">
            <div class="metric-value">\${automationPercent}%</div>
            <div class="metric-label">Automated</div>
            <div style="font-size:10px; color:var(--muted); margin-top:2px;">System vs Human</div>
          </div>
          <div class="metric-card">
            <div class="metric-value">\${timeWindow}</div>
            <div class="metric-label">Time Window</div>
          </div>
        \`;

        // Update subtitle with date/time
        const subtitle = document.getElementById('headerSubtitle');
        if (subtitle) {
          const now = new Date();
          const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
          subtitle.textContent = \`\${totalEmails} emails analyzed | \${actionableCount} actionable | \${dateStr} \${timeStr}\`;
        }
      }

      function renderKeyStatistics() {
        const container = document.getElementById('keyStatistics');
        if (!container) return;
        const summary = insights.summary || insights;
        const keyStats = summary.keyStatistics || insights.keyStatistics;
        container.textContent = keyStats || 'Analyzing email patterns...';
      }
      
      function drawDonut(canvas, series, colors, labels) {
        const ctx = canvas.getContext('2d');
        const w = canvas.width = canvas.clientWidth;
        const h = canvas.height = canvas.clientHeight;
        ctx.clearRect(0,0,w,h);
        const cx = w/2, cy = h/2, r = Math.min(w,h)/2 - 10, inner = r*0.58;
        const total = Math.max(1, series.reduce((a,b)=>a+b,0));
        let start = -Math.PI/2;
        series.forEach((val, i) => {
          const ang = (val/total)*2*Math.PI;
          ctx.beginPath();
          ctx.moveTo(cx,cy);
          ctx.fillStyle = colors[i];
          ctx.arc(cx,cy,r,start,start+ang);
          ctx.lineTo(cx,cy);
          ctx.fill();
          start += ang;
        });
        ctx.beginPath();
        ctx.fillStyle = '#0f1218';
        ctx.arc(cx,cy,inner,0,2*Math.PI);
        ctx.fill();
        const lh = 16;
        labels.forEach((lab,i)=>{
          ctx.fillStyle = colors[i];
          ctx.fillRect(12, 12 + i*(lh+6), 12, 12);
          ctx.fillStyle = '#cfe1ff';
          ctx.font = '12px Segoe UI, Arial';
          ctx.fillText(lab + ': ' + series[i], 30, 22 + i*(lh+6));
        });
      }

      function drawBars(canvas, entries, colors) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width = canvas.clientWidth;
        const h = canvas.height = canvas.clientHeight;
        ctx.clearRect(0,0,w,h);
        
        const total = entries.reduce((sum, e) => sum + e.value, 0);
        if (total === 0) {
          ctx.fillStyle = '#8fa0b6';
          ctx.font = '13px Segoe UI';
          ctx.textAlign = 'center';
          ctx.fillText('No action items', w/2, h/2);
          return;
        }
        
        const pad = 40;
        const n = entries.length || 1;
        const barW = Math.min(60, (w - pad*2) / n * 0.7);
        const max = Math.max(1, Math.max(...entries.map(e=>e.value), 0));
        ctx.font = '12px Segoe UI, Arial';
        entries.forEach((e, i) => {
          const x = pad + i * ((w - pad*2)/n) + (((w - pad*2)/n) - barW)/2;
          const hVal = (e.value/max)*(h - pad*2 - 20);
          ctx.fillStyle = Array.isArray(colors) ? colors[i] : colors;
          ctx.fillRect(x, h - pad - hVal, barW, hVal);
          ctx.fillStyle = '#cfe1ff';
          ctx.fillText(e.label, x + barW/2 - ctx.measureText(e.label).width/2, h - pad + 16);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 14px Segoe UI, Arial';
          ctx.fillText(e.value, x + barW/2 - ctx.measureText(e.value.toString()).width/2, h - pad - hVal - 8);
        });
        ctx.strokeStyle = '#2a3240';
        ctx.beginPath();
        ctx.moveTo(pad, h - pad);
        ctx.lineTo(w - pad, h - pad);
        ctx.stroke();
      }

      function drawProcessingTime(canvas, totalMinutes) {
        const ctx = canvas.getContext('2d');
        const w = canvas.width = canvas.clientWidth;
        const h = canvas.height = canvas.clientHeight;
        ctx.clearRect(0,0,w,h);
        const cx = w/2, cy = h/2 + 10;
        const hours = Math.floor(totalMinutes / 60);
        const mins = Math.round(totalMinutes % 60);
        ctx.fillStyle = '#4e9cff';
        ctx.font = 'bold 48px Segoe UI, Arial';
        const timeText = hours > 0 ? hours + 'h ' + mins + 'm' : mins + 'm';
        const textWidth = ctx.measureText(timeText).width;
        ctx.fillText(timeText, cx - textWidth/2, cy);
        ctx.fillStyle = '#8fa0b6';
        ctx.font = '14px Segoe UI, Arial';
        const label = 'Estimated time to process';
        const labelWidth = ctx.measureText(label).width;
        ctx.fillText(label, cx - labelWidth/2, cy + 30);
      }

      function drawDonut(canvas, series, colors, labels) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width = canvas.clientWidth;
        const h = canvas.height = canvas.clientHeight;
        ctx.clearRect(0,0,w,h);
        
        const total = series.reduce((a,b)=>a+b,0);
        if (total === 0) {
          ctx.fillStyle = '#8fa0b6';
          ctx.font = '13px Segoe UI';
          ctx.textAlign = 'center';
          ctx.fillText('No data available', w/2, h/2);
          return;
        }
        
        // Adjusted to prevent overlap with legend
        const legendWidth = 100;
        const cx = (w - legendWidth)/2, cy = h/2, r = Math.min((w - legendWidth), h)/2 - 15, inner = r*0.6;
        let start = -Math.PI/2;
        
        series.forEach((val, i) => {
          if (val === 0) return;
          const ang = (val/total)*2*Math.PI;
          ctx.beginPath();
          ctx.moveTo(cx,cy);
          ctx.fillStyle = colors[i];
          ctx.arc(cx,cy,r,start,start+ang);
          ctx.lineTo(cx,cy);
          ctx.fill();
          start += ang;
        });
        
        ctx.beginPath();
        ctx.fillStyle = '#0f1218';
        ctx.arc(cx,cy,inner,0,2*Math.PI);
        ctx.fill();
        
        // Legend positioned on right side to avoid overlap
        const lh = 16;
        const legendX = w - legendWidth + 10;
        let visibleCount = 0;
        labels.forEach((lab,i)=>{
          if (series[i] === 0) return;
          const y = 15 + visibleCount*(lh+6);
          ctx.fillStyle = colors[i];
          ctx.fillRect(legendX, y, 10, 10);
          ctx.fillStyle = '#cfe1ff';
          ctx.font = '11px Segoe UI';
          // Truncate long labels to prevent overflow
          const maxLabelWidth = legendWidth - 25;
          let displayLabel = lab;
          if (ctx.measureText(displayLabel + ': ' + series[i]).width > maxLabelWidth) {
            while (ctx.measureText(displayLabel + '...: ' + series[i]).width > maxLabelWidth && displayLabel.length > 3) {
              displayLabel = displayLabel.substring(0, displayLabel.length - 1);
            }
            displayLabel += '...';
          }
          ctx.fillText(displayLabel + ': ' + series[i], legendX + 14, y + 9);
          visibleCount++;
        });
      }

      function drawBars(canvas, entries, colors) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width = canvas.clientWidth;
        const h = canvas.height = canvas.clientHeight;
        ctx.clearRect(0,0,w,h);
        
        const total = entries.reduce((sum, e) => sum + e.value, 0);
        if (total === 0) {
          ctx.fillStyle = '#8fa0b6';
          ctx.font = '13px Segoe UI';
          ctx.textAlign = 'center';
          ctx.fillText('No action items', w/2, h/2);
          return;
        }
        
        const pad = 30;
        const n = entries.length || 1;
        const barW = Math.min(50, (w - pad*2) / n * 0.6);
        const max = Math.max(1, Math.max(...entries.map(e=>e.value), 0));
        
        ctx.font = '11px Segoe UI';
        entries.forEach((e, i) => {
          const x = pad + i * ((w - pad*2)/n) + (((w - pad*2)/n) - barW)/2;
          const hVal = (e.value/max)*(h - pad*2 - 20);
          ctx.fillStyle = Array.isArray(colors) ? colors[i] : colors;
          ctx.fillRect(x, h - pad - hVal, barW, hVal);
          ctx.fillStyle = '#cfe1ff';
          ctx.fillText(e.label, x + barW/2 - ctx.measureText(e.label).width/2, h - pad + 14);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 12px Segoe UI';
          ctx.fillText(e.value, x + barW/2 - ctx.measureText(e.value.toString()).width/2, h - pad - hVal - 6);
        });
      }

      function drawWorkloadTime(canvas, totalMinutes) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width = canvas.clientWidth;
        const h = canvas.height = canvas.clientHeight;
        ctx.clearRect(0,0,w,h);
        
        const cx = w/2, cy = h/2;
        const hours = Math.floor(totalMinutes / 60);
        const mins = Math.round(totalMinutes % 60);
        
        ctx.fillStyle = '#4e9cff';
        ctx.font = 'bold 36px Segoe UI';
        const timeText = hours > 0 ? hours + 'h ' + mins + 'm' : mins + 'm';
        const textWidth = ctx.measureText(timeText).width;
        ctx.fillText(timeText, cx - textWidth/2, cy + 10);
        
        ctx.fillStyle = '#8fa0b6';
        ctx.font = '12px Segoe UI';
        const label = 'Est. processing time';
        const labelWidth = ctx.measureText(label).width;
        ctx.fillText(label, cx - labelWidth/2, cy + 28);
      }

      function renderCharts() {
        if (!insights) return;
        const summary = insights.summary || insights;
        const totalEmails = summary.totalEmails || insights.totalEmails || 0;
        
        // Action Timeline - Horizontal Bars
        const ap = insights.actionPlan || {};
        const immediateCount = (ap.immediate || []).length;
        const shortTermCount = (ap.shortTerm || []).length;
        const longTermCount = (ap.longTerm || []).length;
        const noActionCount = (ap.noAction || []).length;
        
        const timelineContainer = document.getElementById('actionTimelineChart');
        if (timelineContainer) {
          const maxCount = Math.max(immediateCount, shortTermCount, longTermCount, noActionCount, 1);
          timelineContainer.innerHTML = \`
            <div style="display:flex; flex-direction:column; gap:8px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:11px; color:var(--danger); font-weight:600; min-width:70px;">IMMEDIATE</span>
                <div style="flex:1; height:20px; background:var(--vscode-editor-background); border-radius:4px; overflow:hidden; position:relative;">
                  <div style="height:100%; background:var(--danger); width:\${(immediateCount / maxCount * 100).toFixed(0)}%; transition:width 0.3s;"></div>
                  <span style="position:absolute; right:6px; top:50%; transform:translateY(-50%); font-size:12px; font-weight:700; color:var(--text);">\${immediateCount}</span>
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:11px; color:var(--warning); font-weight:600; min-width:70px;">SHORT TERM</span>
                <div style="flex:1; height:20px; background:var(--vscode-editor-background); border-radius:4px; overflow:hidden; position:relative;">
                  <div style="height:100%; background:var(--warning); width:\${(shortTermCount / maxCount * 100).toFixed(0)}%; transition:width 0.3s;"></div>
                  <span style="position:absolute; right:6px; top:50%; transform:translateY(-50%); font-size:12px; font-weight:700; color:var(--text);">\${shortTermCount}</span>
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:11px; color:var(--accent); font-weight:600; min-width:70px;">LONG TERM</span>
                <div style="flex:1; height:20px; background:var(--vscode-editor-background); border-radius:4px; overflow:hidden; position:relative;">
                  <div style="height:100%; background:var(--accent); width:\${(longTermCount / maxCount * 100).toFixed(0)}%; transition:width 0.3s;"></div>
                  <span style="position:absolute; right:6px; top:50%; transform:translateY(-50%); font-size:12px; font-weight:700; color:var(--text);">\${longTermCount}</span>
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:11px; color:var(--muted); font-weight:600; min-width:70px;">NO ACTION</span>
                <div style="flex:1; height:20px; background:var(--vscode-editor-background); border-radius:4px; overflow:hidden; position:relative;">
                  <div style="height:100%; background:var(--vscode-input-background); width:\${(noActionCount / maxCount * 100).toFixed(0)}%; transition:width 0.3s;"></div>
                  <span style="position:absolute; right:6px; top:50%; transform:translateY(-50%); font-size:12px; font-weight:700; color:var(--text);">\${noActionCount}</span>
                </div>
              </div>
            </div>
          \`;
        }

        // Workload Distribution
        const workload = insights.workloadAnalysis || {};
        const totalMinutes = workload.totalEstimatedMinutes || (totalEmails * 3);
        const hours = Math.floor(totalMinutes / 60);
        const mins = Math.round(totalMinutes % 60);
        const timeText = hours > 0 ? hours + 'h ' + mins + 'm' : mins + 'm';
        
        const workloadContainer = document.getElementById('workloadChart');
        if (workloadContainer) {
          workloadContainer.innerHTML = \`
            <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; padding:20px 0;">
              <div style="font-size:42px; font-weight:700; color:var(--accent); margin-bottom:8px;">\${timeText}</div>
              <div style="font-size:13px; color:var(--muted);">Estimated Processing Time</div>
            </div>
          \`;
        }

        // Communication Source Distribution
        const commVol = insights.communicationPatterns?.communicationVolume || {};
        const automated = commVol.automated || summary.automatedCount || insights.automatedCount || 0;
        const human = commVol.human || summary.humanCount || insights.humanCount || 0;
        const total = automated + human;
        
        const commContainer = document.getElementById('communicationChart');
        if (commContainer && total > 0) {
          const automatedPercent = (automated / total * 100).toFixed(0);
          const humanPercent = (human / total * 100).toFixed(0);
          commContainer.innerHTML = \`
            <div style="display:flex; flex-direction:column; gap:12px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:11px; color:var(--accent-2); font-weight:600; min-width:70px;">AUTOMATED</span>
                <div style="flex:1; height:20px; background:var(--vscode-editor-background); border-radius:4px; overflow:hidden; position:relative;">
                  <div style="height:100%; background:var(--accent-2); width:\${automatedPercent}%; transition:width 0.3s;"></div>
                  <span style="position:absolute; right:6px; top:50%; transform:translateY(-50%); font-size:12px; font-weight:700; color:var(--text);">\${automated} (\${automatedPercent}%)</span>
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:11px; color:var(--accent); font-weight:600; min-width:70px;">HUMAN</span>
                <div style="flex:1; height:20px; background:var(--vscode-editor-background); border-radius:4px; overflow:hidden; position:relative;">
                  <div style="height:100%; background:var(--accent); width:\${humanPercent}%; transition:width 0.3s;"></div>
                  <span style="position:absolute; right:6px; top:50%; transform:translateY(-50%); font-size:12px; font-weight:700; color:var(--text);">\${human} (\${humanPercent}%)</span>
                </div>
              </div>
            </div>
          \`;
        } else if (commContainer) {
          commContainer.innerHTML = '<p style="color:var(--muted); font-style:italic; text-align:center; padding:20px 0;">No data available</p>';
        }
      }

      function renderActionPlan() {
        const container = document.getElementById('actionPlanContent');
        if (!container) return;
        
        const ap = insights.actionPlan;
        if (!ap || (!ap.immediate?.length && !ap.shortTerm?.length && !ap.longTerm?.length && !ap.noAction?.length)) {
          container.innerHTML = '<p style="color:var(--muted); font-style:italic;">No action items identified.</p>';
          return;
        }
        
        let html = '<div style="display:grid; gap:12px;">';
        
        if (ap.immediate && ap.immediate.length > 0) {
          html += renderActionCategoryButton('immediate', '🔴', 'Immediate', ap.immediate);
        }
        if (ap.shortTerm && ap.shortTerm.length > 0) {
          html += renderActionCategoryButton('shortTerm', '🟡', 'Short Term', ap.shortTerm);
        }
        if (ap.longTerm && ap.longTerm.length > 0) {
          html += renderActionCategoryButton('longTerm', '🔵', 'Long Term', ap.longTerm);
        }
        if (ap.noAction && ap.noAction.length > 0) {
          html += renderActionCategoryButton('noAction', '📋', 'No Action Required', ap.noAction);
        }
        
        html += '</div>';
        container.innerHTML = html;
        attachActionPlanHandlers();
      }

      function renderActionCategoryButton(id, icon, title, items) {
        const emailIds = items.map(item => {
          return typeof item === 'object' && item !== null ? item.emailId : '';
        }).filter(id => id);
        
        let html = \`<button class="action-category-btn" data-category="\${id}" data-email-ids='\${JSON.stringify(emailIds)}'>\`;
        html += \`<span style="font-size:24px;">\${icon}</span>\`;
        html += \`<div style="flex:1; text-align:left;">\`;
        html += \`<div style="font-weight:600; font-size:14px; color:var(--text); margin-bottom:2px;">\${title}</div>\`;
        html += \`<div style="font-size:12px; color:var(--muted);">\${items.length} email\${items.length !== 1 ? 's' : ''}</div>\`;
        html += \`</div>\`;
        html += \`<span style="font-size:18px; color:var(--muted);">→</span>\`;
        html += \`</button>\`;
        return html;
      }

      function renderActionCategory(id, icon, title, items, expanded) {
        let html = '<div class="action-category">';
        html += \`<div class="action-category-header" data-category="\${id}">\`;
        html += \`<span class="action-category-icon">\${icon}</span>\`;
        html += \`<span class="action-category-title">\${title} (\${items.length})</span>\`;
        html += \`<span class="action-category-toggle">\${expanded ? '▲' : '▼'}</span>\`;
        html += '</div>';
        html += \`<div id="action-\${id}" class="action-category-list" style="display:\${expanded ? 'block' : 'none'};\ ">\`;
        
        items.forEach((item, idx) => {
          const isObject = typeof item === 'object' && item !== null;
          const emailId = isObject ? item.emailId : '';
          const itemTitle = isObject ? item.title : item;
          const priority = isObject ? item.priority : '';
          const estimatedMinutes = isObject ? item.estimatedMinutes : null;
          const deadline = isObject ? item.deadline : '';
          const sender = isObject ? item.sender : '';
          const reason = isObject ? item.reason : '';
          
          html += \`<div class="action-email-item" \${emailId ? \`data-email-id="\${escapeHtml(emailId)}" style="cursor:pointer;"\` : ''}>\`;
          html += \`<div class="action-email-subject">\`;
          html += \`<span style="color:var(--accent); font-weight:600;">\${idx + 1}.</span> \`;
          html += escapeHtml(itemTitle);
          if (priority) {
            html += \` <span class="badge \${priority}">\${priority}</span>\`;
          }
          html += '</div>';
          
          if (estimatedMinutes || deadline || sender || reason) {
            html += '<div class="action-email-meta">';
            if (estimatedMinutes) html += \`<span>⏱️ \${estimatedMinutes} min</span>\`;
            if (deadline) html += \`<span>📅 \${deadline}</span>\`;
            if (sender) html += \`<span>👤 \${escapeHtml(sender)}</span>\`;
            if (reason) html += \`<span>ℹ️ \${escapeHtml(reason)}</span>\`;
            html += '</div>';
          }
          
          html += '</div>';
        });
        
        html += '</div></div>';
        return html;
      }

      function attachActionPlanHandlers() {
        // New button-based interaction
        document.querySelectorAll('.action-category-btn').forEach(btn => {
          btn.addEventListener('click', function() {
            const category = this.getAttribute('data-category');
            const emailIds = JSON.parse(this.getAttribute('data-email-ids') || '[]');
            vscode.postMessage({ 
              command: 'filterByActionPlan', 
              category: category,
              emailIds: emailIds
            });
          });
        });
        
        // Keep old handlers for backward compatibility (if old style exists)
        document.querySelectorAll('.action-category-header').forEach(header => {
          header.addEventListener('click', function() {
            const category = this.getAttribute('data-category');
            const list = document.getElementById('action-' + category);
            const toggle = this.querySelector('.action-category-toggle');
            if (list) {
              if (list.style.display === 'none') {
                list.style.display = 'block';
                toggle.textContent = '▲';
              } else {
                list.style.display = 'none';
                toggle.textContent = '▼';
              }
            }
          });
        });
        
        document.querySelectorAll('.action-email-item[data-email-id]').forEach(item => {
          item.addEventListener('click', function() {
            const emailId = this.getAttribute('data-email-id');
            if (emailId) {
              vscode.postMessage({ command: 'openEmail', emailId: emailId });
            }
          });
          
          item.addEventListener('mouseenter', function() {
            this.style.backgroundColor = 'var(--vscode-list-hoverBackground)';
          });
          item.addEventListener('mouseleave', function() {
            this.style.backgroundColor = '';
          });
        });
      }

      function renderWorkloadAnalysis() {
        const container = document.getElementById('workloadAnalysisContent');
        if (!container) return;
        
        const workload = insights.workloadAnalysis || {};
        const summary = insights.summary || insights;
        const totalEmails = summary.totalEmails || insights.totalEmails || 0;
        
        // Calculate default values if not provided
        const totalMinutes = workload.totalEstimatedMinutes || (totalEmails * 3);
        
        if (totalMinutes === 0 && !workload.complexity && (!workload.focusAreas || workload.focusAreas.length === 0)) {
          container.innerHTML = '<p style="color:var(--muted); font-style:italic;">Analyzing workload...</p>';
          return;
        }
        
        let html = '';
        
        html += '<div class="stat-row">';
        html += '<span class="stat-label">Total Time</span>';
        html += \`<span class="stat-value">\${workload.totalEstimatedMinutes || 0} min</span>\`;
        html += '</div>';
        
        html += '<div class="stat-row">';
        html += '<span class="stat-label">Urgent Tasks</span>';
        html += \`<span class="stat-value">\${workload.urgentTasksMinutes || 0} min</span>\`;
        html += '</div>';
        
        html += '<div class="stat-row">';
        html += '<span class="stat-label">Routine Tasks</span>';
        html += \`<span class="stat-value">\${workload.routineTasksMinutes || 0} min</span>\`;
        html += '</div>';
        
        html += '<div class="stat-row">';
        html += '<span class="stat-label">Reading Time</span>';
        html += \`<span class="stat-value">\${workload.readingTimeMinutes || 0} min</span>\`;
        html += '</div>';
        
        if (workload.complexity) {
          html += '<div class="stat-row">';
          html += '<span class="stat-label">Complexity</span>';
          html += \`<span class="stat-value"><span class="badge">\${workload.complexity}</span></span>\`;
          html += '</div>';
        }
        
        if (workload.focusAreas && workload.focusAreas.length > 0) {
          html += '<div style="margin-top:16px; padding-top:12px; border-top:1px solid var(--border);">';
          html += '<h3 style="margin:0 0 10px; font-size:12px; font-weight:600; color:var(--muted); text-transform:uppercase; letter-spacing:0.5px;">Focus Areas</h3>';
          workload.focusAreas.forEach(area => {
            html += \`<div style="padding:8px; background:var(--vscode-editor-background); border-radius:6px; margin-bottom:6px; font-size:12px; color:var(--text);">\${escapeHtml(area)}</div>\`;
          });
          html += '</div>';
        }
        
        if (workload.peakActivity) {
          html += '<div style="margin-top:16px; padding-top:12px; border-top:1px solid var(--border);">';
          html += '<h3 style="margin:0 0 8px; font-size:12px; font-weight:600; color:var(--muted); text-transform:uppercase; letter-spacing:0.5px;">Peak Activity</h3>';
          html += \`<p style="color:var(--text); font-size:12px; margin:0; line-height:1.5;">\${escapeHtml(workload.peakActivity)}</p>\`;
          html += '</div>';
        }
        
        if (workload.workloadTrend) {
          html += '<div style="margin-top:16px; padding-top:12px; border-top:1px solid #1e2634;">';
          html += '<h3 style="margin:0 0 8px; font-size:12px; font-weight:600; color:var(--muted); text-transform:uppercase; letter-spacing:0.5px;">Workload Trend</h3>';
          html += \`<p style="color:var(--text); font-size:12px; margin:0; line-height:1.5;">\${escapeHtml(workload.workloadTrend)}</p>\`;
          html += '</div>';
        }
        
        container.innerHTML = html;
      }

      function renderCommunicationIntelligence() {
        const container = document.getElementById('communicationIntelligenceContent');
        if (!container) return;
        
        const patterns = insights.communicationPatterns || {};
        const notableSenders = insights.notableSenders || [];
        const hasTopSenders = patterns.topSenders && patterns.topSenders.length > 0;
        const hasNotableSenders = notableSenders.length > 0;
        const hasResponseRequired = patterns.responseRequired && Object.keys(patterns.responseRequired).length > 0;
        
        if (!hasTopSenders && !hasNotableSenders && !hasResponseRequired) {
          container.innerHTML = '<p style="color:var(--muted); font-style:italic;">Analyzing communication patterns...</p>';
          return;
        }
        
        let html = '<div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap:16px;">';
        
        // Notable Senders Section
        if (hasNotableSenders || hasTopSenders) {
          html += '<div>';
          html += '<h3 style="margin:0 0 12px; font-size:12px; font-weight:600; color:var(--muted); text-transform:uppercase; letter-spacing:0.5px;">Key Correspondents</h3>';
          
          // Combine notable senders and top senders (prioritize notableSenders if both exist)
          if (hasNotableSenders) {
            notableSenders.forEach(sender => {
              html += '<div class="sender-card">';
              html += '<div class="sender-header">';
              html += \`<div class="sender-name">\${escapeHtml(sender.name)}</div>\`;
              html += \`<div class="sender-count">\${sender.emailCount || 0}</div>\`;
              html += '</div>';
              html += '<div class="sender-meta">';
              if (sender.priority) {
                html += \`<span class="badge \${sender.priority}">\${sender.priority}</span>\`;
              }
              if (sender.relationship) {
                html += \`<span class="badge">\${sender.relationship}</span>\`;
              }
              html += '</div>';
              if (sender.trend) {
                html += \`<div style="font-size:12px; color:var(--muted); margin-top:4px;">Trend: \${escapeHtml(sender.trend)}</div>\`;
              }
              if (sender.context) {
                html += \`<div class="sender-insight">\${escapeHtml(sender.context)}</div>\`;
              }
              html += '</div>';
            });
          } else if (hasTopSenders) {
            patterns.topSenders.forEach(sender => {
              html += '<div class="sender-card">';
              html += '<div class="sender-header">';
              html += \`<div class="sender-name">\${escapeHtml(sender.name)}</div>\`;
              html += \`<div class="sender-count">\${sender.emailCount}</div>\`;
              html += '</div>';
              html += '<div class="sender-meta">';
              html += \`<span class="badge \${sender.avgPriority}">\${sender.avgPriority}</span>\`;
              html += \`<span class="badge">\${sender.type}</span>\`;
              html += \`<span style="font-size:11px; color:var(--muted);">Action: \${(sender.actionableRatio * 100).toFixed(0)}%</span>\`;
              html += '</div>';
              if (sender.insight) {
                html += \`<div class="sender-insight">\${escapeHtml(sender.insight)}</div>\`;
              }
              html += '</div>';
            });
          }
          html += '</div>';
        }
        
        // Communication Volume & Response Timeline Section
        if (patterns.communicationVolume || hasResponseRequired) {
          html += '<div>';
          
          if (patterns.communicationVolume) {
            html += '<h3 style="margin:0 0 12px; font-size:12px; font-weight:600; color:var(--muted); text-transform:uppercase; letter-spacing:0.5px;">Communication Volume</h3>';
            html += '<div class="stat-row">';
            html += '<span class="stat-label">Automated</span>';
            html += \`<span class="stat-value">\${patterns.communicationVolume.automated || 0}</span>\`;
            html += '</div>';
            html += '<div class="stat-row">';
            html += '<span class="stat-label">Human</span>';
            html += \`<span class="stat-value">\${patterns.communicationVolume.human || 0}</span>\`;
            html += '</div>';
          }
          
          if (hasResponseRequired) {
            html += '<div style="margin-top:16px;">';
            html += '<h3 style="margin:0 0 12px; font-size:12px; font-weight:600; color:var(--muted); text-transform:uppercase; letter-spacing:0.5px;">Response Timeline</h3>';
            html += '<div class="stat-row">';
            html += '<span class="stat-label">Urgent</span>';
            html += \`<span class="stat-value">\${patterns.responseRequired.urgent || 0}</span>\`;
            html += '</div>';
            html += '<div class="stat-row">';
            html += '<span class="stat-label">Same Day</span>';
            html += \`<span class="stat-value">\${patterns.responseRequired.sameDay || 0}</span>\`;
            html += '</div>';
            html += '<div class="stat-row">';
            html += '<span class="stat-label">This Week</span>';
            html += \`<span class="stat-value">\${patterns.responseRequired.thisWeek || 0}</span>\`;
            html += '</div>';
            html += '<div class="stat-row">';
            html += '<span class="stat-label">No Response</span>';
            html += \`<span class="stat-value">\${patterns.responseRequired.noResponse || 0}</span>\`;
            html += '</div>';
            html += '</div>';
          }
          
          html += '</div>';
        }
        
        html += '</div>';
        container.innerHTML = html;
      }

      function renderThreadAnalysis() {
        const container = document.getElementById('threadAnalysisContent');
        if (!container) return;
        
        const threadAnalysis = insights.threadAnalysis || {};
        const hasData = threadAnalysis.activeThreads || threadAnalysis.mostActiveThread || 
                       (threadAnalysis.requiresFollowup && threadAnalysis.requiresFollowup.length > 0);
        
        if (!hasData) {
          container.innerHTML = '<p style="color:var(--muted); font-style:italic;">Analyzing email threads...</p>';
          return;
        }
        
        let html = '';
        
        html += '<div class="stat-row">';
        html += '<span class="stat-label">Active Threads</span>';
        html += \`<span class="stat-value">\${threadAnalysis.activeThreads || 0}</span>\`;
        html += '</div>';
        
        if (threadAnalysis.mostActiveThread) {
          html += '<div class="stat-row">';
          html += '<span class="stat-label">Most Active</span>';
          html += \`<span class="stat-value" style="font-size:12px;">\${escapeHtml(threadAnalysis.mostActiveThread)}</span>\`;
          html += '</div>';
        }
        
        if (threadAnalysis.requiresFollowup && threadAnalysis.requiresFollowup.length > 0) {
          html += '<div style="margin-top:16px;">';
          html += '<h3 style="margin:0 0 12px; font-size:12px; font-weight:600; color:var(--muted); text-transform:uppercase; letter-spacing:0.5px;">Requires Follow-up</h3>';
          threadAnalysis.requiresFollowup.forEach(thread => {
            html += '<div class="thread-item">';
            html += '<div class="thread-header">';
            html += \`<div class="thread-title">\${escapeHtml(thread.thread)}</div>\`;
            html += \`<div class="thread-status">\${thread.emailCount} emails</div>\`;
            html += '</div>';
            html += \`<div style="font-size:12px; color:var(--muted); margin-bottom:4px;">\${escapeHtml(thread.status)}</div>\`;
            html += \`<div style="font-size:11px; color:var(--muted);">Last: \${escapeHtml(thread.lastUpdate)}</div>\`;
            html += '</div>';
          });
          html += '</div>';
        }
        
        container.innerHTML = html;
      }

      function renderCategoryBreakdown() {
        const container = document.getElementById('categoryBreakdownContent');
        if (!container) return;
        
        const categoryBreakdown = insights.categoryBreakdown;
        if (!categoryBreakdown) {
          container.innerHTML = '<p style="color:var(--muted); font-style:italic;">No category breakdown available.</p>';
          return;
        }
        
        let html = '<div style="display:grid; gap:8px;">';
        Object.keys(categoryBreakdown).forEach((category, catIndex) => {
          const items = categoryBreakdown[category];
          
          if (Array.isArray(items) && items.length > 0) {
            const emailIds = items.map(item => item.emailId).filter(id => id);
            html += \`<button class="category-breakdown-btn" data-category="\${escapeHtml(category)}" data-email-ids='\${JSON.stringify(emailIds)}'>\`;
            html += '<span style="font-size:20px;">📋</span>';
            html += \`<div style="flex:1; text-align:left;">\`;
            html += \`<div style="font-weight:600; font-size:13px; color:var(--text);">\${escapeHtml(category)}</div>\`;
            html += \`<div style="font-size:11px; color:var(--muted);">\${items.length} email\${items.length !== 1 ? 's' : ''}</div>\`;
            html += \`</div>\`;
            html += \`<span style="font-size:16px; color:var(--muted);">→</span>\`;
            html += \`</button>\`;
          }
        });
        html += '</div>';
        
        container.innerHTML = html;
        attachCategoryHandlers();
      }

      function attachCategoryHandlers() {
        document.querySelectorAll('.category-breakdown-btn').forEach(btn => {
          btn.addEventListener('click', function() {
            const category = this.getAttribute('data-category');
            const emailIds = JSON.parse(this.getAttribute('data-email-ids') || '[]');
            vscode.postMessage({ 
              command: 'filterByCategory', 
              category: category,
              emailIds: emailIds
            });
          });
        });
        
        // Keep old handlers for backward compatibility
        document.querySelectorAll('#categoryBreakdownContent .action-category-header').forEach(header => {
          header.addEventListener('click', function() {
            const catAttr = this.getAttribute('data-category');
            if (!catAttr) return;
            const list = document.getElementById('action-' + catAttr);
            const toggle = this.querySelector('.action-category-toggle');
            if (list && toggle) {
              if (list.style.display === 'none') {
                list.style.display = 'block';
                toggle.textContent = '▲';
              } else {
                list.style.display = 'none';
                toggle.textContent = '▼';
              }
            }
          });
        });
        
        document.querySelectorAll('#categoryBreakdownContent .action-email-item').forEach(item => {
          item.addEventListener('click', function() {
            const emailId = this.getAttribute('data-email-id');
            if (emailId) {
              vscode.postMessage({ command: 'openEmail', emailId: emailId });
            }
          });
          
          item.addEventListener('mouseenter', function() {
            this.style.backgroundColor = 'var(--vscode-list-hoverBackground)';
          });
          item.addEventListener('mouseleave', function() {
            this.style.backgroundColor = '';
          });
        });
      }

      function renderKeyInsights() {
        const container = document.getElementById('keyInsightsContent');
        if (!container) return;
        
        const keyInsights = insights.keyInsights || [];
        if (keyInsights.length === 0) {
          container.innerHTML = '<p style="color:var(--muted); font-style:italic;">Generating insights...</p>';
          return;
        }
        
        let html = '';
        keyInsights.forEach(insight => {
          html += \`<div class="insight-item">\${escapeHtml(insight)}</div>\`;
        });
        
        container.innerHTML = html;
      }

      function renderRecommendations() {
        const container = document.getElementById('recommendationsContent');
        if (!container) return;
        
        const recommendations = insights.recommendations || [];
        if (recommendations.length === 0) {
          container.innerHTML = '<p style="color:var(--muted); font-style:italic;">Analyzing patterns for recommendations...</p>';
          return;
        }
        
        let html = '';
        recommendations.forEach(rec => {
          html += '<div class="suggestion-item recommendation">';
          html += '<div class="rule-title">';
          html += \`<span>\${escapeHtml(rec.title)}</span>\`;
          html += \`<span class="badge impact-\${rec.impact}">Impact: \${rec.impact}</span>\`;
          html += \`<span class="badge effort-\${rec.effort}">Effort: \${rec.effort}</span>\`;
          html += '</div>';
          html += \`<div class="rule-desc">\${escapeHtml(rec.description)}</div>\`;
          if (rec.type) {
            html += \`<div style="margin-top:6px;"><span class="badge">\${rec.type}</span></div>\`;
          }
          html += '</div>';
        });
        
        container.innerHTML = html;
      }

      function renderProductivityMetrics() {
        const container = document.getElementById('productivityMetricsContent');
        if (!container) return;
        
        const metrics = insights.productivityMetrics || {};
        
        if (!metrics.signalToNoiseRatio && !metrics.actionableDensity && !metrics.prioritizationQuality) {
          container.innerHTML = '<p style="color:var(--muted); font-style:italic;">Calculating productivity metrics...</p>';
          return;
        }
        
        let html = '';
        
        html += '<div class="stat-row">';
        html += '<span class="stat-label">Signal-to-Noise Ratio</span>';
        html += \`<span class="stat-value">\${metrics.signalToNoiseRatio ? (metrics.signalToNoiseRatio * 100).toFixed(1) + '%' : 'N/A'}</span>\`;
        html += '</div>';
        
        html += '<div class="stat-row">';
        html += '<span class="stat-label">Actionable Density</span>';
        html += \`<span class="stat-value">\${escapeHtml(metrics.actionableDensity || 'N/A')}</span>\`;
        html += '</div>';
        
        html += '<div class="stat-row">';
        html += '<span class="stat-label">Prioritization Quality</span>';
        html += \`<span class="stat-value" style="font-size:12px;">\${escapeHtml(metrics.prioritizationQuality || 'N/A')}</span>\`;
        html += '</div>';
        
        html += '<div class="stat-row">';
        html += '<span class="stat-label">Interruption Score</span>';
        html += \`<span class="stat-value">\${escapeHtml(metrics.interruptionScore || 'N/A')}</span>\`;
        html += '</div>';
        
        if (metrics.automationOpportunity) {
          html += '<div style="margin-top:16px;">';
          html += '<h3>Automation Opportunity</h3>';
          html += \`<p style="color:var(--muted); font-size:13px; margin:0;">\${escapeHtml(metrics.automationOpportunity)}</p>\`;
          html += '</div>';
        }
        
        if (metrics.focusRecommendation) {
          html += '<div style="margin-top:16px;">';
          html += '<h3>Focus Recommendation</h3>';
          html += \`<p style="color:var(--success); font-size:13px; margin:0; font-weight:600;">\${escapeHtml(metrics.focusRecommendation)}</p>\`;
          html += '</div>';
        }
        
        container.innerHTML = html;
      }

    })();
  </script>
</body>
</html>`;
    }


}
