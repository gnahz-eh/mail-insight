import * as vscode from 'vscode';
import { Email, EmailInsights, EmailAnalysisResult } from '../types';

export class DashboardViewProvider {
    private panel: vscode.WebviewPanel | undefined;

    constructor(private readonly extensionUri: vscode.Uri) {}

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
            emails: this.convertEmailsForDashboard(emails),
            insights: {
                ...insights,
                categories: insights.categories instanceof Map 
                    ? Object.fromEntries(insights.categories) 
                    : insights.categories
            }
        };
        
        console.log('Sending data to webview:', {
            emailCount: dataToSend.emails.length,
            insightsKeys: Object.keys(dataToSend.insights)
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
                emails: this.convertEmailsForDashboard(emails),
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
    :root { --bg:#0f1218; --card:#171c24; --muted:#8fa0b6; --text:#e9eef7; --accent:#4e9cff; --accent-2:#7c4dff; --success:#3ecf8e; --warning:#ffb020; --danger:#ff5a5f; --chip:#223047; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; background: linear-gradient(180deg, #0b0e14, var(--bg)); color: var(--text); }
    header { display:flex; align-items:center; justify-content:space-between; padding:16px 24px; border-bottom:1px solid #1f2530; position:sticky; top:0; background: rgba(15,18,24,0.9); backdrop-filter: blur(6px); z-index:10; }
    .brand { display:flex; align-items:center; gap:12px; }
    .logo { width:36px; height:36px; border-radius:10px; background: linear-gradient(135deg, var(--accent), var(--accent-2)); display:flex; align-items:center; justify-content:center; font-weight:700; color:white; box-shadow:0 6px 20px rgba(78,156,255,.3); }
    .title { font-size:18px; font-weight:700; }
    nav.tabs { display:flex; gap:6px; }
    .tab-btn { background:transparent; color:var(--muted); border:1px solid #2a3240; padding:8px 12px; border-radius:10px; cursor:pointer; }
    .tab-btn.active { color:var(--text); border-color:var(--accent); background:#152033; }
    main { padding:20px; max-width:1200px; margin:0 auto; }
    .grid { display:grid; grid-template-columns: repeat(12, 1fr); gap:16px; }
    .card { background:var(--card); border:1px solid #212938; border-radius:16px; padding:16px; box-shadow:0 10px 30px rgba(0,0,0,.25); }
    .card h2 { margin:0 0 12px; font-size:18px; }
    .charts { display:grid; grid-template-columns: repeat(12, 1fr); gap:16px; }
    .chart-card { background:#121722; border:1px solid #1e2634; border-radius:12px; padding:12px; }
    canvas { width:100%; height:220px; }
    .section { display:none; }
    .section.active { display:block; }
    .btn { background:#2a3850; color:var(--text); border:1px solid #3a4860; padding:6px 12px; border-radius:8px; cursor:pointer; font-size:13px; }
    .btn:hover { background:#3a4860; }
    .btn.primary { background:var(--accent); color:white; border-color:var(--accent); }
    .btn.small { padding:4px 8px; font-size:11px; }
    .suggestion-item { padding:12px; border-left:3px solid var(--accent); background:#121824; border-radius:8px; margin-bottom:12px; }
    .suggestion-item.insight { border-left-color:#7c4dff; }
    .suggestion-item.action { border-left-color:#4e9cff; }
    .suggestion-item .rule-title { font-weight:600; margin-bottom:6px; color:var(--accent); display:flex; align-items:center; gap:8px; }
    .suggestion-item .rule-title .badge { font-size:10px; padding:2px 6px; border-radius:4px; background:#2a3850; color:#8fa0b6; text-transform:uppercase; }
    .suggestion-item .rule-desc { color:var(--muted); font-size:13px; line-height:1.5; }
    .suggestion-item .rule-impact { margin-top:6px; font-size:12px; color:var(--success); }
    .action-category { margin-bottom:12px; }
    .action-category-header { display:flex; align-items:center; gap:10px; padding:12px; background:#1a2332; border-radius:8px; cursor:pointer; transition:background 0.2s; }
    .action-category-header:hover { background:#1e2838; }
    .action-category-icon { font-size:18px; }
    .action-category-title { flex:1; font-weight:600; color:var(--text); }
    .action-category-toggle { color:var(--muted); font-size:12px; }
    .action-category-list { margin-top:8px; padding-left:12px; }
    .action-email-item { padding:10px; background:#0d1117; border-left:3px solid var(--accent); border-radius:6px; margin-bottom:8px; }
    .action-email-subject { font-weight:500; color:var(--text); margin-bottom:4px; }
    .action-email-sender { font-size:12px; color:var(--muted); }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <div class="logo">EI</div>
      <div>
        <div class="title">Email Insights Dashboard</div>
        <div style="color:var(--muted); font-size:12px;">Analysis Summary</div>
      </div>
    </div>
    <nav class="tabs">
      <button class="tab-btn active" data-tab="dashboard">Dashboard</button>
    </nav>
  </header>

  <main>
    <section id="dashboard" class="section active">
      <div class="grid">
        <!-- Charts Row -->
        <div class="charts" style="grid-column: span 12;">
          <div class="chart-card" style="grid-column: span 4;">
            <h3 style="margin:0 0 8px;">Severity Distribution</h3>
            <canvas id="chartImportance"></canvas>
          </div>
          <div class="chart-card" style="grid-column: span 4;">
            <h3 style="margin:0 0 8px;">Actions Needed</h3>
            <canvas id="chartActions"></canvas>
          </div>
          <div class="chart-card" style="grid-column: span 4;">
            <h3 style="margin:0 0 8px;">Processing Time Estimate</h3>
            <canvas id="chartProcessing"></canvas>
          </div>
        </div>

        <!-- Action Emails List -->
        <div class="card" style="grid-column: span 12;">
          <h2>⚡ Action Needed</h2>
          <p style="color:var(--muted); font-size:13px; margin:0 0 16px;">Action items grouped by urgency - click to expand each category</p>
          <div id="actionEmailsList"></div>
        </div>

        <!-- Category Breakdown -->
        <div class="card" style="grid-column: span 12;">
          <h2>📂 Category Breakdown</h2>
          <p style="color:var(--muted); font-size:13px; margin:0 0 16px;">Emails organized by category - click to view details</p>
          <div id="categoryBreakdownList"></div>
        </div>

        <!-- AI Insights & Suggestions -->
        <div class="card" style="grid-column: span 12;">
          <h2>🤖 Key Insights</h2>
          <p style="color:var(--muted); font-size:13px; margin:0 0 16px;">Based on analysis of email content, patterns, and communication dynamics</p>
          <div id="insightsList"></div>
        </div>
      </div>
    </section>
  </main>

  <script>
    (function() {
      const vscode = acquireVsCodeApi();
      
      let emails, insights;
      
      // Listen for data from extension
      window.addEventListener('message', event => {
        const message = event.data;
        if (message.command === 'loadData') {
          emails = message.emails;
          insights = message.insights;
          
          renderCharts();
          renderInsights();
        }
      });
      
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
        const ctx = canvas.getContext('2d');
        const w = canvas.width = canvas.clientWidth;
        const h = canvas.height = canvas.clientHeight;
        ctx.clearRect(0,0,w,h);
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

      function renderCharts() {
        if (!insights) return;
        
        drawDonut(
          document.getElementById('chartImportance'),
          [insights.highPriority || 0, insights.mediumPriority || 0, insights.lowPriority || 0],
          ['#ffb020', '#b992ff', '#73d487'],
          ['High', 'Medium', 'Low']
        );

        // Get action counts from actionPlan if available
        const immediateCount = insights.actionPlan && insights.actionPlan.immediate ? insights.actionPlan.immediate.length : (insights.highPriority || 0);
        const shortTermCount = insights.actionPlan && insights.actionPlan.shortTerm ? insights.actionPlan.shortTerm.length : (insights.mediumPriority || 0);
        const longTermCount = insights.actionPlan && insights.actionPlan.longTerm ? insights.actionPlan.longTerm.length : (insights.lowPriority || 0);
        
        drawBars(
          document.getElementById('chartActions'),
          [
            { label: 'Immediate', value: immediateCount },
            { label: 'Short Term', value: shortTermCount },
            { label: 'Long Term', value: longTermCount }
          ],
          ['#ff5a5f', '#ffb020', '#4e9cff']
        );

        const totalMinutes = (insights.totalEmails || 0) * 3;
        drawProcessingTime(document.getElementById('chartProcessing'), totalMinutes);
        
        // Render action emails list and category breakdown
        renderActionEmailsList();
        renderCategoryBreakdown();
      }

      function renderInsights() {
        const container = document.getElementById('insightsList');
        if (!insights || !insights.insights || insights.insights === '') {
          container.innerHTML = '<div style="color:var(--muted); text-align:center; padding:20px;">✅ Your inbox looks well-managed! No specific insights at this time.</div>';
          return;
        }

        let insightsHtml = insights.insights
          .replace(/^# (.*?)$/gm, '<h1 style="font-size:20px; margin:16px 0 8px; color:var(--accent);">$1</h1>')
          .replace(/^## (.*?)$/gm, '<h2 style="font-size:16px; margin:12px 0 6px; color:var(--text); font-weight:600;">$1</h2>')
          .replace(/^### (.*?)$/gm, '<h3 style="font-size:14px; margin:8px 0 4px; color:var(--muted);">$1</h3>')
          .replace(/\\*\\*(.*?)\\*\\*/g, '<strong style="color:var(--accent);">$1</strong>')
          .replace(/^[-•]\\s*(.*?)$/gm, '<li style="margin:4px 0;">$1</li>')
          .replace(/^---$/gm, '<hr style="border:none; border-top:1px solid #2a3850; margin:16px 0;">')
          .replace(/\\n\\n/g, '<br><br>')
          .replace(/\\n/g, '<br>');
        
        insightsHtml = insightsHtml.replace(/(<li[^>]*>.*?<\\/li>(?:<br>)*)+/g, function(match) {
          const items = match.replace(/<br>/g, '');
          return '<ul style="margin:8px 0; padding-left:24px; list-style:disc;">' + items + '</ul>';
        });

        container.innerHTML = '<div class="suggestion-item insight"><div class="rule-desc" style="line-height:1.6;">' + insightsHtml + '</div></div>';
      }
      
      function renderActionEmailsList() {
        const container = document.getElementById('actionEmailsList');
        if (!container || !insights) return;
        
        let html = '';
        
        // Helper to escape HTML
        function escapeHtml(text) {
          const div = document.createElement('div');
          div.textContent = text;
          return div.innerHTML;
        }
        
        // If we have actionPlan from LLM, show those action items
        if (insights.actionPlan) {
          const ap = insights.actionPlan;
          
          // Immediate category
          if (ap.immediate && ap.immediate.length > 0) {
            html += '<div class="action-category">';
            html += '<div class="action-category-header" data-category="immediate">';
            html += '<span class="action-category-icon">🔴</span>';
            html += '<span class="action-category-title">Immediate (' + ap.immediate.length + ')</span>';
            html += '<span class="action-category-toggle">▼</span>';
            html += '</div>';
            html += '<div id="action-immediate" class="action-category-list">';
            ap.immediate.forEach(function(item, idx) {
              html += '<div class="action-email-item">';
              html += '<div class="action-email-subject"><span style="color:var(--accent); font-weight:600;">' + (idx + 1) + '.</span> ' + escapeHtml(item) + '</div>';
              html += '</div>';
            });
            html += '</div>';
            html += '</div>';
          }
          
          // Short Term category
          if (ap.shortTerm && ap.shortTerm.length > 0) {
            html += '<div class="action-category">';
            html += '<div class="action-category-header" data-category="shortTerm">';
            html += '<span class="action-category-icon">🟡</span>';
            html += '<span class="action-category-title">Short Term (' + ap.shortTerm.length + ')</span>';
            html += '<span class="action-category-toggle">▼</span>';
            html += '</div>';
            html += '<div id="action-shortTerm" class="action-category-list" style="display:none;">';
            ap.shortTerm.forEach(function(item, idx) {
              html += '<div class="action-email-item">';
              html += '<div class="action-email-subject"><span style="color:var(--accent); font-weight:600;">' + (idx + 1) + '.</span> ' + escapeHtml(item) + '</div>';
              html += '</div>';
            });
            html += '</div>';
            html += '</div>';
          }
          
          // Long Term category
          if (ap.longTerm && ap.longTerm.length > 0) {
            html += '<div class="action-category">';
            html += '<div class="action-category-header" data-category="longTerm">';
            html += '<span class="action-category-icon">🔵</span>';
            html += '<span class="action-category-title">Long Term (' + ap.longTerm.length + ')</span>';
            html += '<span class="action-category-toggle">▼</span>';
            html += '</div>';
            html += '<div id="action-longTerm" class="action-category-list" style="display:none;">';
            ap.longTerm.forEach(function(item, idx) {
              html += '<div class="action-email-item">';
              html += '<div class="action-email-subject"><span style="color:var(--accent); font-weight:600;">' + (idx + 1) + '.</span> ' + escapeHtml(item) + '</div>';
              html += '</div>';
            });
            html += '</div>';
            html += '</div>';
          }
        } else if (emails) {
          // Fallback: Group emails by priority if no actionPlan
          const immediateEmails = emails.filter(function(e) { return e.severity === 'high'; });
          const shortTermEmails = emails.filter(function(e) { return e.severity === 'medium'; });
          const longTermEmails = emails.filter(function(e) { return e.severity === 'low'; });
          
          // Immediate category
          if (immediateEmails.length > 0) {
            html += '<div class="action-category">';
            html += '<div class="action-category-header" data-category="immediate">';
            html += '<span class="action-category-icon">🔴</span>';
            html += '<span class="action-category-title">Immediate (' + immediateEmails.length + ')</span>';
            html += '<span class="action-category-toggle">▼</span>';
            html += '</div>';
            html += '<div id="action-immediate" class="action-category-list">';
            immediateEmails.forEach(function(email) {
              html += '<div class="action-email-item">';
              html += '<div class="action-email-subject">' + escapeHtml(email.subject) + '</div>';
              html += '<div class="action-email-sender">' + escapeHtml(email.sender) + '</div>';
              html += '</div>';
            });
            html += '</div>';
            html += '</div>';
          }
          
          // Short Term category
          if (shortTermEmails.length > 0) {
            html += '<div class="action-category">';
            html += '<div class="action-category-header" data-category="shortTerm">';
            html += '<span class="action-category-icon">🟡</span>';
            html += '<span class="action-category-title">Short Term (' + shortTermEmails.length + ')</span>';
            html += '<span class="action-category-toggle">▼</span>';
            html += '</div>';
            html += '<div id="action-shortTerm" class="action-category-list" style="display:none;">';
            shortTermEmails.forEach(function(email) {
              html += '<div class="action-email-item">';
              html += '<div class="action-email-subject">' + escapeHtml(email.subject) + '</div>';
              html += '<div class="action-email-sender">' + escapeHtml(email.sender) + '</div>';
              html += '</div>';
            });
            html += '</div>';
            html += '</div>';
          }
          
          // Long Term category
          if (longTermEmails.length > 0) {
            html += '<div class="action-category">';
            html += '<div class="action-category-header" data-category="longTerm">';
            html += '<span class="action-category-icon">🔵</span>';
            html += '<span class="action-category-title">Long Term (' + longTermEmails.length + ')</span>';
            html += '<span class="action-category-toggle">▼</span>';
            html += '</div>';
            html += '<div id="action-longTerm" class="action-category-list" style="display:none;">';
            longTermEmails.forEach(function(email) {
              html += '<div class="action-email-item">';
              html += '<div class="action-email-subject">' + escapeHtml(email.subject) + '</div>';
              html += '<div class="action-email-sender">' + escapeHtml(email.sender) + '</div>';
              html += '</div>';
            });
            html += '</div>';
            html += '</div>';
          }
        }
        
        container.innerHTML = html;
        
        // Add click handlers after HTML is inserted
        document.querySelectorAll('.action-category-header').forEach(function(header) {
          header.addEventListener('click', function() {
            const category = this.getAttribute('data-category');
            const list = document.getElementById('action-' + category);
            const toggle = this.querySelector('.action-category-toggle');
            
            if (list.style.display === 'none') {
              list.style.display = 'block';
              toggle.textContent = '▲';
            } else {
              list.style.display = 'none';
              toggle.textContent = '▼';
            }
          });
        });
      }

      function renderCategoryBreakdown() {
        const container = document.getElementById('categoryBreakdownList');
        if (!container || !insights || !insights.categoryBreakdown) {
          if (container) {
            container.innerHTML = '<p style="color:var(--vscode-descriptionForeground); font-style:italic;">No category breakdown available.</p>';
          }
          return;
        }

        let html = '';
        const categoryBreakdown = insights.categoryBreakdown;

        // Helper to escape HTML
        function escapeHtml(text) {
          const div = document.createElement('div');
          div.textContent = text;
          return div.innerHTML;
        }

        Object.keys(categoryBreakdown).forEach(function(category, catIndex) {
          const items = categoryBreakdown[category];
          
          // Handle new array format with email details
          if (Array.isArray(items)) {
            html += '<div class="action-category">';
            html += '<div class="action-category-header" data-category="cat' + catIndex + '">';
            html += '<span class="action-category-icon">📋</span>';
            html += '<span class="action-category-title">' + escapeHtml(category) + ' (' + items.length + ')</span>';
            html += '<span class="action-category-toggle">▼</span>';
            html += '</div>';
            html += '<div id="action-cat' + catIndex + '" class="action-category-list" style="display:none;">';
            
            items.forEach(function(item, idx) {
              html += '<div class="action-email-item" data-email-id="' + escapeHtml(item.emailId) + '" style="cursor:pointer; transition: background-color 0.2s;">';
              html += '<div class="action-email-subject">';
              html += '<span style="color:var(--vscode-charts-blue); font-weight:600;">' + (idx + 1) + '.</span> ';
              html += escapeHtml(item.title);
              html += '</div>';
              html += '<div class="action-email-sender" style="font-size:11px; color:var(--vscode-descriptionForeground); margin-top:2px;">Click to view email</div>';
              html += '</div>';
            });
            
            html += '</div>';
            html += '</div>';
          }
          // Handle old count format (for backwards compatibility)
          else if (typeof items === 'number') {
            html += '<div class="action-category">';
            html += '<div class="action-category-header">';
            html += '<span class="action-category-icon">📋</span>';
            html += '<span class="action-category-title">' + escapeHtml(category) + ' (' + items + ')</span>';
            html += '</div>';
            html += '</div>';
          }
        });

        container.innerHTML = html;

        // Add click handlers for category headers
        document.querySelectorAll('#categoryBreakdownList .action-category-header').forEach(function(header) {
          const catAttr = header.getAttribute('data-category');
          if (!catAttr) return; // Skip if no category attribute (count-only format)
          
          header.addEventListener('click', function() {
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

        // Add click handlers for email items
        document.querySelectorAll('#categoryBreakdownList .action-email-item').forEach(function(item) {
          item.addEventListener('click', function() {
            const emailId = this.getAttribute('data-email-id');
            if (emailId) {
              vscode.postMessage({
                command: 'openEmail',
                emailId: emailId
              });
            }
          });

          // Hover effect
          item.addEventListener('mouseenter', function() {
            this.style.backgroundColor = 'var(--vscode-list-hoverBackground)';
          });
          item.addEventListener('mouseleave', function() {
            this.style.backgroundColor = '';
          });
        });
      }
    })();
  </script>
</body>
</html>`;
    }

    private convertEmailsForDashboard(emails: Email[]): any[] {
        return emails.map(email => {
            let severity: 'high' | 'medium' | 'low' = 'low';
            const subject = email.subject.toLowerCase();
            const body = (email.bodyPreview || '').toLowerCase();

            if (
                subject.includes('urgent') ||
                subject.includes('important') ||
                subject.includes('action required') ||
                email.importance === 'high'
            ) {
                severity = 'high';
            } else if (
                subject.includes('meeting') ||
                subject.includes('review') ||
                subject.includes('follow-up') ||
                email.importance === 'normal'
            ) {
                severity = 'medium';
            }

            return {
                id: email.id,
                subject: email.subject,
                sender: email.from.name || email.from.address,
                ts: new Date(email.receivedDateTime).getTime(),
                severity,
                unread: true,
                needsAction: severity === 'high'
            };
        });
    }
}
