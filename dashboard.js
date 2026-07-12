/* ============================================
   MaintainIQ – Dashboard Logic
   Stats, Charts, Activity, Service Table
   ============================================ */

function initDashboard() {
  renderStats();
  renderDonutChart();
  renderCategoryChart();
  renderRecentActivity();
  renderOpenIssues();
  renderServiceTable();
  populateIssueAssetSelect();
}

/* ---------- Stats Cards ---------- */
function renderStats() {
  const assets = Storage.getAssets();
  const issues = Storage.getIssues();

  const total = assets.length;
  const operational = assets.filter(a => a.status === 'Operational').length;
  const issueReported = assets.filter(a => a.status === 'Issue Reported').length;
  const maintenance = assets.filter(a => a.status === 'Maintenance').length;
  const outOfService = assets.filter(a => a.status === 'Out of Service').length;
  const resolved = issues.filter(i => i.status === 'Resolved' || i.status === 'Closed').length;

  const grid = document.getElementById('statsGrid');
  if (!grid) return;

  grid.innerHTML = `
    <div class="stat-card blue animate-fade-in-up stagger-1">
      <div class="stat-card-header">
        <div class="stat-icon blue"><i class="fa-solid fa-boxes-stacked"></i></div>
      </div>
      <div class="stat-value">${total}</div>
      <div class="stat-label">Total Assets</div>
    </div>
    <div class="stat-card green animate-fade-in-up stagger-2">
      <div class="stat-card-header">
        <div class="stat-icon green"><i class="fa-solid fa-circle-check"></i></div>
        <span class="stat-change up">${total ? Math.round(operational / total * 100) : 0}%</span>
      </div>
      <div class="stat-value">${operational}</div>
      <div class="stat-label">Operational</div>
    </div>
    <div class="stat-card orange animate-fade-in-up stagger-3">
      <div class="stat-card-header">
        <div class="stat-icon orange"><i class="fa-solid fa-triangle-exclamation"></i></div>
      </div>
      <div class="stat-value">${issueReported}</div>
      <div class="stat-label">Issues Reported</div>
    </div>
    <div class="stat-card yellow animate-fade-in-up stagger-4">
      <div class="stat-card-header">
        <div class="stat-icon yellow"><i class="fa-solid fa-wrench"></i></div>
      </div>
      <div class="stat-value">${maintenance}</div>
      <div class="stat-label">In Maintenance</div>
    </div>
    <div class="stat-card red animate-fade-in-up stagger-5">
      <div class="stat-card-header">
        <div class="stat-icon red"><i class="fa-solid fa-circle-xmark"></i></div>
      </div>
      <div class="stat-value">${outOfService}</div>
      <div class="stat-label">Out of Service</div>
    </div>
    <div class="stat-card purple animate-fade-in-up stagger-6">
      <div class="stat-card-header">
        <div class="stat-icon purple"><i class="fa-solid fa-check-double"></i></div>
      </div>
      <div class="stat-value">${resolved}</div>
      <div class="stat-label">Resolved Issues</div>
    </div>
  `;
}

/* ---------- Donut Chart (CSS) ---------- */
function renderDonutChart() {
  const container = document.getElementById('donutChart');
  if (!container) return;

  const assets = Storage.getAssets();
  const total = assets.length || 1;

  const statuses = [
    { label: 'Operational', color: 'var(--green)', count: assets.filter(a => a.status === 'Operational').length },
    { label: 'Issue Reported', color: 'var(--orange)', count: assets.filter(a => a.status === 'Issue Reported').length },
    { label: 'Maintenance', color: 'var(--yellow)', count: assets.filter(a => a.status === 'Maintenance').length },
    { label: 'Out of Service', color: 'var(--red)', count: assets.filter(a => a.status === 'Out of Service').length }
  ];

  /* Build conic-gradient */
  let gradientParts = [];
  let currentPercent = 0;
  statuses.forEach(s => {
    const percent = (s.count / total) * 100;
    if (percent > 0) {
      gradientParts.push(`${s.color} ${currentPercent}% ${currentPercent + percent}%`);
      currentPercent += percent;
    }
  });

  const gradient = gradientParts.length > 0
    ? `conic-gradient(${gradientParts.join(', ')})`
    : 'conic-gradient(var(--border) 0% 100%)';

  const operationalPercent = Math.round((statuses[0].count / total) * 100);

  container.innerHTML = `
    <div class="donut-chart" style="background:${gradient};">
      <div class="donut-chart-center">
        <div class="donut-center-value">${operationalPercent}%</div>
        <div class="donut-center-label">Healthy</div>
      </div>
    </div>
    <div class="donut-legend">
      ${statuses.map(s => `
        <div class="donut-legend-item">
          <div class="donut-legend-dot" style="background:${s.color};"></div>
          <span>${s.label}</span>
          <span class="donut-legend-value">${s.count}</span>
        </div>
      `).join('')}
    </div>
  `;
}

/* ---------- Category Bar Chart ---------- */
function renderCategoryChart() {
  const container = document.getElementById('categoryChart');
  if (!container) return;

  const assets = Storage.getAssets();
  const total = assets.length || 1;

  /* Count by category */
  const catMap = {};
  assets.forEach(a => {
    catMap[a.category] = (catMap[a.category] || 0) + 1;
  });

  const colors = ['blue', 'green', 'yellow', 'red', 'orange', 'purple', 'cyan', 'blue'];
  const entries = Object.entries(catMap).sort((a, b) => b[1] - a[1]);

  container.innerHTML = entries.map(([cat, count], i) => {
    const percent = Math.round((count / total) * 100);
    return `
      <div class="chart-bar-group">
        <div class="chart-bar-label">
          <span>${cat}</span>
          <span>${count} (${percent}%)</span>
        </div>
        <div class="chart-bar-track">
          <div class="chart-bar-fill ${colors[i % colors.length]}" data-width="${percent}"></div>
        </div>
      </div>
    `;
  }).join('');

  /* Animate bars */
  requestAnimationFrame(() => {
    container.querySelectorAll('.chart-bar-fill').forEach(bar => {
      bar.style.width = bar.dataset.width + '%';
    });
  });
}

/* ---------- Recent Activity Timeline ---------- */
function renderRecentActivity() {
  const container = document.getElementById('recentActivity');
  if (!container) return;

  const history = Storage.getHistory().slice(0, 8);

  if (history.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon"><i class="fa-solid fa-clock-rotate-left"></i></div>
        <h3>No Activity Yet</h3>
        <p>Actions will appear here as you use the platform.</p>
      </div>
    `;
    return;
  }

  const dotColors = {
    'Issue Reported': 'orange',
    'Status Changed': 'yellow',
    'Issue Assigned': 'blue',
    'Inspection Started': '',
    'Maintenance Started': 'yellow',
    'Service Completed': 'green',
    'Issue Resolved': 'green',
    'Issue Closed': 'green',
    'Issue Reopened': 'red',
    'Asset Created': 'blue',
    'Asset Deleted': 'red',
    'Maintenance Completed': 'green'
  };

  container.innerHTML = `
    <div class="timeline">
      ${history.map(h => `
        <div class="timeline-item">
          <div class="timeline-dot ${dotColors[h.action] || ''}"></div>
          <div class="timeline-content">
            <div class="timeline-title">${Utils.escapeHtml(h.action)}</div>
            <div class="timeline-meta">${Utils.escapeHtml(h.actor)} · ${Utils.timeAgo(h.date)}</div>
            ${h.details ? `<div class="timeline-desc">${Utils.escapeHtml(h.details)}</div>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

/* ---------- Open Issues List ---------- */
function renderOpenIssues() {
  const container = document.getElementById('openIssues');
  if (!container) return;

  const issues = Storage.getIssues().filter(i =>
    i.status !== 'Closed' && i.status !== 'Resolved'
  );

  if (issues.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon"><i class="fa-solid fa-circle-check"></i></div>
        <h3>All Clear</h3>
        <p>No open issues at the moment.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = issues.map(issue => {
    const asset = Storage.getAssetByCode(issue.assetCode);
    return `
      <div style="display:flex;align-items:flex-start;gap:12px;padding:12px 0;border-bottom:1px solid var(--border-light);">
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
            <span class="badge ${Utils.priorityBadge(issue.priority)}">${issue.priority}</span>
            <span style="font-size:13px;font-weight:600;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${Utils.escapeHtml(issue.title)}</span>
          </div>
          <div style="font-size:12px;color:var(--text-muted);">
            ${issue.number} · ${asset ? Utils.escapeHtml(asset.name) : issue.assetCode} · ${Utils.timeAgo(issue.createdAt)}
          </div>
        </div>
        <span class="badge ${Utils.statusBadge(issue.status)}" style="flex-shrink:0;">${issue.status}</span>
      </div>
    `;
  }).join('');
}

/* ---------- Upcoming Service Table ---------- */
function renderServiceTable() {
  const tbody = document.querySelector('#serviceTable tbody');
  if (!tbody) return;

  const assets = Storage.getAssets()
    .filter(a => a.nextService)
    .sort((a, b) => new Date(a.nextService) - new Date(b.nextService));

  if (assets.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:30px;color:var(--text-muted);">No service schedules found.</td></tr>';
    return;
  }

  tbody.innerHTML = assets.map(a => {
    const days = Utils.daysUntil(a.nextService);
    const isOverdue = days !== null && days < 0;
    const isSoon = days !== null && days >= 0 && days <= 7;

    let statusHtml = '';
    if (isOverdue) {
      statusHtml = '<span class="badge badge-red"><span class="badge-dot"></span>Overdue</span>';
    } else if (isSoon) {
      statusHtml = '<span class="badge badge-yellow"><span class="badge-dot"></span>Due Soon</span>';
    } else {
      statusHtml = '<span class="badge badge-green"><span class="badge-dot"></span>Scheduled</span>';
    }

    return `
      <tr style="cursor:pointer;" onclick="window.location.href='asset-details.html?code=${a.code}'">
        <td style="font-weight:600;">${Utils.escapeHtml(a.name)}</td>
        <td><code style="font-size:12px;color:var(--text-muted);">${a.code}</code></td>
        <td>${Utils.escapeHtml(a.location)}</td>
        <td>${Utils.formatDate(a.lastService)}</td>
        <td style="${isOverdue ? 'color:var(--red);font-weight:600;' : ''}">${Utils.formatDate(a.nextService)}</td>
        <td>${statusHtml}</td>
      </tr>
    `;
  }).join('');
}

/* ---------- Populate Asset Select for Issue Form ---------- */
function populateIssueAssetSelect() {
  const select = document.getElementById('issueAsset');
  if (!select) return;

  const assets = Storage.getAssets();
  select.innerHTML = '<option value="">Choose Asset</option>' +
    assets.map(a => `<option value="${a.code}">${a.name} (${a.code})</option>`).join('');
}

/* ---------- Open Add Asset Modal ---------- */
function openAddAssetModal() {
  /* Auto-generate next code */
  const assets = Storage.getAssets();
  const maxNum = assets.reduce((max, a) => {
    const m = a.code.match(/AST-(\d+)/);
    return m ? Math.max(max, parseInt(m[1])) : max;
  }, 0);

  document.getElementById('assetCode').value = 'AST-' + String(maxNum + 1).padStart(4, '0');
  document.getElementById('addAssetForm').reset();
  document.getElementById('assetCode').value = 'AST-' + String(maxNum + 1).padStart(4, '0');

  /* Clear errors */
  document.getElementById('assetCodeError').parentElement.classList.remove('has-error');

  Modal.open('addAssetModal');
}

/* ---------- Handle Add Asset Submit ---------- */
function handleAddAsset(e) {
  e.preventDefault();

  const code = document.getElementById('assetCode').value.trim();
  const name = document.getElementById('assetName').value.trim();
  const category = document.getElementById('assetCategory').value;
  const location = document.getElementById('assetLocation').value.trim();
  const condition = document.getElementById('assetCondition').value;
  const status = document.getElementById('assetStatus').value;
  const technician = document.getElementById('assetTechnician').value.trim();
  const lastService = document.getElementById('assetLastService').value;
  const nextService = document.getElementById('assetNextService').value;

  /* Duplicate check */
  if (Storage.getAssetByCode(code)) {
    document.getElementById('assetCodeError').parentElement.classList.add('has-error');
    return;
  }

  document.getElementById('assetCodeError').parentElement.classList.remove('has-error');

  const result = Storage.addAsset({
    code, name, category, location, condition, status, technician, lastService, nextService
  });

  if (result.success) {
    HistoryManager.logAssetCreated(code, name);
    Storage.addNotification({ text: `New asset "${name}" created with code ${code}` });

    Modal.close('addAssetModal');
    Toast.success('Asset Created', result.message);

    /* Refresh dashboard */
    initDashboard();
    /* Update sidebar badge */
    document.getElementById('sidebar').innerHTML = getSidebarHTML();
    Sidebar.setActiveNav();
  } else {
    Toast.error('Error', result.message);
  }
}

/* ---------- Open Report Issue Modal ---------- */
function openReportIssueModal() {
  document.getElementById('reportIssueForm').reset();
  document.getElementById('aiTriageBox').classList.add('hidden');
  populateIssueAssetSelect();
  Modal.open('reportIssueModal');
}

/* ---------- Handle Report Issue Submit ---------- */
function handleReportIssue(e) {
  e.preventDefault();

  const assetCode = document.getElementById('issueAsset').value;
  const description = document.getElementById('issueDescription').value.trim();
  const title = document.getElementById('issueTitle').value.trim();
  const priority = document.getElementById('issuePriority').value;
  const category = document.getElementById('issueCategory').value;
  const evidence = document.getElementById('issueEvidence').value.trim();
  const reporterName = document.getElementById('issueReporterName').value.trim();
  const reporterEmail = document.getElementById('issueReporterEmail').value.trim();

  if (!assetCode || !title || !priority || !category || !reporterName || !reporterEmail) {
    Toast.warning('Missing Fields', 'Please fill all required fields.');
    return;
  }

  const result = Storage.addIssue({
    assetCode, title, description, priority, category,
    reporterName, reporterEmail, evidence
  });

  if (result.success) {
    HistoryManager.logIssueReported(assetCode, result.number, title, reporterName);
    Storage.addNotification({ text: `New issue ${result.number} reported for ${assetCode}: ${title}` });

    Modal.close('reportIssueModal');
    Toast.success('Issue Reported', `Issue ${result.number} created successfully!`);

    initDashboard();
    document.getElementById('sidebar').innerHTML = getSidebarHTML();
    Sidebar.setActiveNav();
    Notifications.updateBadge();
  } else {
    Toast.error('Error', result.message);
  }
}

/* ---------- Init on DOM Ready ---------- */
document.addEventListener('DOMContentLoaded', () => {
  /* Build sidebar & header */
  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.innerHTML = getSidebarHTML();

  const header = document.getElementById('topHeader');
  if (header) header.innerHTML = getTopHeaderHTML('Dashboard');

  /* Init app */
  initApp('Dashboard');

  /* Init dashboard data */
  initDashboard();
});