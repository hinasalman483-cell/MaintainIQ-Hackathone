/* ============================================
   MaintainIQ – History Manager
   Logs all actions, renders history views
   ============================================ */

const HistoryManager = {

  /* ---- Logging Methods ---- */

  logAssetCreated(code, name, actor = 'System') {
    Storage.addHistory({
      assetCode: code,
      issueNumber: null,
      actor: actor,
      action: 'Asset Created',
      details: `Asset "${name}" created with code ${code}`
    });
  },

  logIssueReported(assetCode, issueNumber, title, reporter) {
    Storage.addHistory({
      assetCode: assetCode,
      issueNumber: issueNumber,
      actor: reporter,
      action: 'Issue Reported',
      details: `Issue "${title}" reported`
    });
  },

  logStatusChange(assetCode, issueNumber, oldStatus, newStatus, actor) {
    Storage.addHistory({
      assetCode: assetCode,
      issueNumber: issueNumber,
      actor: actor,
      action: 'Status Changed',
      details: issueNumber
        ? `Issue status: ${oldStatus} → ${newStatus}`
        : `Asset status: ${oldStatus} → ${newStatus}`
    });
  },

  logIssueAssigned(assetCode, issueNumber, technician, actor = 'System') {
    Storage.addHistory({
      assetCode: assetCode,
      issueNumber: issueNumber,
      actor: actor,
      action: 'Issue Assigned',
      details: `Assigned to ${technician}`
    });
  },

  logInspectionStarted(assetCode, issueNumber, actor) {
    Storage.addHistory({
      assetCode: assetCode,
      issueNumber: issueNumber,
      actor: actor,
      action: 'Inspection Started',
      details: 'Technician started on-site inspection'
    });
  },

  logMaintenanceStarted(assetCode, issueNumber, notes, actor) {
    Storage.addHistory({
      assetCode: assetCode,
      issueNumber: issueNumber,
      actor: actor,
      action: 'Maintenance Started',
      details: notes || 'Maintenance work started'
    });
  },

  logMaintenanceCompleted(assetCode, issueNumber, maintenance, actor) {
    let details = 'Maintenance completed.';
    if (maintenance.partsReplaced) details += ` Parts replaced: ${maintenance.partsReplaced}.`;
    if (maintenance.cost) details += ` Cost: $${maintenance.cost}.`;
    if (maintenance.notes) details += ` Notes: ${maintenance.notes}`;

    Storage.addHistory({
      assetCode: assetCode,
      issueNumber: issueNumber,
      actor: actor,
      action: 'Maintenance Completed',
      details: details
    });
  },

  logIssueResolved(assetCode, issueNumber, actor) {
    Storage.addHistory({
      assetCode: assetCode,
      issueNumber: issueNumber,
      actor: actor,
      action: 'Issue Resolved',
      details: 'Issue marked as resolved'
    });
  },

  logIssueClosed(assetCode, issueNumber, actor) {
    Storage.addHistory({
      assetCode: assetCode,
      issueNumber: issueNumber,
      actor: actor,
      action: 'Issue Closed',
      details: 'Issue closed'
    });
  },

  logIssueReopened(assetCode, issueNumber, actor, reason = '') {
    Storage.addHistory({
      assetCode: assetCode,
      issueNumber: issueNumber,
      actor: actor,
      action: 'Issue Reopened',
      details: reason ? `Reopened: ${reason}` : 'Issue reopened'
    });
  },

  logServiceCompleted(assetCode, actor, notes = '') {
    Storage.addHistory({
      assetCode: assetCode,
      issueNumber: null,
      actor: actor,
      action: 'Service Completed',
      details: notes || 'Scheduled service completed'
    });
  },

  logAssetDeleted(code, name, actor = 'System') {
    Storage.addHistory({
      assetCode: code,
      issueNumber: null,
      actor: actor,
      action: 'Asset Deleted',
      details: `Asset "${name}" (${code}) was deleted`
    });
  },

  /* ---- Render History for Asset Details ---- */
  renderAssetHistory(containerId, assetCode) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const history = Storage.getHistoryByAsset(assetCode);

    if (history.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i class="fa-solid fa-clock-rotate-left"></i></div>
          <h3>No History</h3>
          <p>This asset has no recorded activity yet.</p>
        </div>
      `;
      return;
    }

    const dotColors = {
      'Asset Created': 'blue',
      'Issue Reported': 'orange',
      'Status Changed': 'yellow',
      'Issue Assigned': '',
      'Inspection Started': '',
      'Maintenance Started': 'yellow',
      'Maintenance Completed': 'green',
      'Issue Resolved': 'green',
      'Issue Closed': 'green',
      'Issue Reopened': 'red',
      'Service Completed': 'green',
      'Asset Deleted': 'red'
    };

    container.innerHTML = `
      <div class="timeline">
        ${history.map(h => `
          <div class="timeline-item">
            <div class="timeline-dot ${dotColors[h.action] || ''}"></div>
            <div class="timeline-content">
              <div class="timeline-title">${Utils.escapeHtml(h.action)}</div>
              <div class="timeline-meta">
                ${Utils.escapeHtml(h.actor)}
                ${h.issueNumber ? ` · <span style="color:var(--primary);font-weight:600;">${h.issueNumber}</span>` : ''}
                · ${Utils.formatDateTime(h.date)}
              </div>
              ${h.details ? `<div class="timeline-desc">${Utils.escapeHtml(h.details)}</div>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  },

  /* ---- Render Full History Page ---- */
  renderFullHistory(containerId, searchTerm = '', filters = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;

    let history = Storage.getHistory();

    /* Apply search */
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      history = history.filter(h =>
        (h.action && h.action.toLowerCase().includes(term)) ||
        (h.actor && h.actor.toLowerCase().includes(term)) ||
        (h.details && h.details.toLowerCase().includes(term)) ||
        (h.assetCode && h.assetCode.toLowerCase().includes(term)) ||
        (h.issueNumber && h.issueNumber.toLowerCase().includes(term))
      );
    }

    /* Apply filters */
    if (filters.action) {
      history = history.filter(h => h.action === filters.action);
    }

    if (history.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon"><i class="fa-solid fa-clock-rotate-left"></i></div>
          <h3>No History Found</h3>
          <p>${searchTerm ? 'No results match your search.' : 'No history recorded yet.'}</p>
        </div>
      `;
      return;
    }

    const dotColors = {
      'Asset Created': 'blue',
      'Issue Reported': 'orange',
      'Status Changed': 'yellow',
      'Issue Assigned': '',
      'Inspection Started': '',
      'Maintenance Started': 'yellow',
      'Maintenance Completed': 'green',
      'Issue Resolved': 'green',
      'Issue Closed': 'green',
      'Issue Reopened': 'red',
      'Service Completed': 'green',
      'Asset Deleted': 'red'
    };

    container.innerHTML = `
      <div class="timeline">
        ${history.slice(0, 50).map(h => `
          <div class="timeline-item">
            <div class="timeline-dot ${dotColors[h.action] || ''}"></div>
            <div class="timeline-content">
              <div class="timeline-title">${Utils.escapeHtml(h.action)}</div>
              <div class="timeline-meta">
                ${Utils.escapeHtml(h.actor)}
                ${h.assetCode ? ` · <a href="asset-details.html?code=${h.assetCode}" style="color:var(--primary);font-weight:600;">${h.assetCode}</a>` : ''}
                ${h.issueNumber ? ` · <span style="color:var(--orange);font-weight:600;">${h.issueNumber}</span>` : ''}
                · ${Utils.formatDateTime(h.date)}
              </div>
              ${h.details ? `<div class="timeline-desc">${Utils.escapeHtml(h.details)}</div>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
      ${history.length > 50 ? `<div style="text-align:center;padding:16px;color:var(--text-muted);font-size:12px;">Showing 50 of ${history.length} entries</div>` : ''}
    `;
  }
};
