/* ============================================
   MaintainIQ – Common Utilities
   Sidebar, Toast, Theme, Loading, Helpers
   ============================================ */

/* ---------- Toast Notification System ---------- */
const Toast = {
  container: null,

  init() {
    this.container = document.getElementById('toastContainer');
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'toastContainer';
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    }
  },

  show(type, title, message, duration = 4000) {
    if (!this.container) this.init();

    const icons = {
      success: 'fa-check',
      error: 'fa-xmark',
      warning: 'fa-exclamation',
      info: 'fa-info'
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <div class="toast-icon"><i class="fa-solid ${icons[type] || icons.info}"></i></div>
      <div class="toast-content">
        <div class="toast-title">${this._escape(title)}</div>
        <div class="toast-message">${this._escape(message)}</div>
      </div>
      <button class="toast-close" onclick="Toast.dismiss(this.parentElement)">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;

    this.container.appendChild(toast);

    /* Auto remove */
    if (duration > 0) {
      setTimeout(() => this.dismiss(toast), duration);
    }

    return toast;
  },

  dismiss(toast) {
    if (!toast || toast.classList.contains('removing')) return;
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  },

  success(title, msg) { return this.show('success', title, msg); },
  error(title, msg) { return this.show('error', title, msg); },
  warning(title, msg) { return this.show('warning', title, msg); },
  info(title, msg) { return this.show('info', title, msg); },

  _escape(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
};

/* ---------- Theme Manager ---------- */
const Theme = {
  init() {
    const settings = Storage.getSettings();
    const theme = settings.theme || 'light';
    this.apply(theme);

    /* Listen for system preference */
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      const settings = Storage.getSettings();
      if (!settings.theme || settings.theme === 'auto') {
        this.apply(e.matches ? 'dark' : 'light');
      }
    });
  },

  apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    this._updateIcon(theme);
  },

  toggle() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    this.apply(next);
    Storage.saveSettings({ ...Storage.getSettings(), theme: next });
  },

  _updateIcon(theme) {
    const btn = document.getElementById('themeToggle');
    if (!btn) return;
    const icon = btn.querySelector('i');
    if (icon) {
      icon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    }
  }
};

/* ---------- Sidebar Manager ---------- */
const Sidebar = {
  el: null,
  overlay: null,

  init() {
    this.el = document.getElementById('sidebar');
    this.overlay = document.getElementById('sidebarOverlay');

    /* Toggle button */
    const toggleBtn = document.getElementById('sidebarToggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => this.toggleDesktop());
    }

    /* Mobile menu button */
    const mobileBtn = document.getElementById('mobileMenuBtn');
    if (mobileBtn) {
      mobileBtn.addEventListener('click', () => this.toggleMobile());
    }

    /* Overlay click closes sidebar on mobile */
    if (this.overlay) {
      this.overlay.addEventListener('click', () => this.closeMobile());
    }

    /* Set active nav item based on current page */
    this.setActiveNav();

    /* Close mobile on resize */
    window.addEventListener('resize', () => {
      if (window.innerWidth > 768) {
        this.closeMobile();
      }
    });
  },

  toggleDesktop() {
    if (!this.el) return;
    this.el.classList.toggle('collapsed');
  },

  toggleMobile() {
    if (!this.el) return;
    this.el.classList.toggle('mobile-open');
    if (this.overlay) this.overlay.classList.toggle('active');
  },

  closeMobile() {
    if (!this.el) return;
    this.el.classList.remove('mobile-open');
    if (this.overlay) this.overlay.classList.remove('active');
  },

  setActiveNav() {
    const page = window.location.pathname.split('/').pop() || 'index.html';
    const navItems = document.querySelectorAll('.nav-item');

    const pageMap = {
      'index.html': 'Dashboard',
      'dashboard.html': 'Dashboard',
      'assets.html': 'Assets',
      'asset-details.html': 'Assets',
      'public-asset.html': null, /* No sidebar on public page */
      '': 'Dashboard'
    };

    const activePage = pageMap[page];
    if (!activePage) return;

    navItems.forEach(item => {
      const text = item.querySelector('span');
      if (text && text.textContent.trim() === activePage) {
        item.classList.add('active');
      }
    });
  }
};

/* ---------- Notification Panel ---------- */
const Notifications = {
  panel: null,

  init() {
    this.panel = document.getElementById('notificationsPanel');
    const btn = document.getElementById('notifBtn');
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggle();
      });
    }

    /* Close on outside click */
    document.addEventListener('click', (e) => {
      if (this.panel && !this.panel.contains(e.target)) {
        this.close();
      }
    });

    this.updateBadge();
  },

  toggle() {
    if (!this.panel) return;
    this.panel.classList.toggle('active');
    if (this.panel.classList.contains('active')) {
      this.render();
    }
  },

  close() {
    if (this.panel) this.panel.classList.remove('active');
  },

  render() {
    const list = this.panel.querySelector('.notification-list');
    if (!list) return;

    const notifs = Storage.getNotifications();

    if (notifs.length === 0) {
      list.innerHTML = '<div style="padding:30px;text-align:center;color:var(--text-muted);font-size:13px;">No notifications</div>';
      return;
    }

    list.innerHTML = notifs.slice(0, 10).map(n => `
      <div class="notification-item">
        <div class="notification-dot ${n.read ? 'read' : ''}"></div>
        <div>
          <div class="notification-text">${this._escape(n.text)}</div>
          <div class="notification-time">${this._timeAgo(n.date)}</div>
        </div>
      </div>
    `).join('');
  },

  updateBadge() {
    const badge = document.getElementById('notifBadge');
    if (!badge) return;
    const count = Storage.getUnreadCount();
    badge.style.display = count > 0 ? 'block' : 'none';
  },

  _escape(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  _timeAgo(dateStr) {
    const now = new Date();
    const date = new Date(dateStr);
    const diff = Math.floor((now - date) / 1000);

    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    if (diff < 604800) return Math.floor(diff / 86400) + 'd ago';
    return date.toLocaleDateString();
  }
};

/* ---------- Loading Screen ---------- */
const Loading = {
  hide() {
    const screen = document.getElementById('loadingScreen');
    if (screen) {
      screen.classList.add('hidden');
      setTimeout(() => screen.remove(), 400);
    }
  }
};

/* ---------- Modal Helper ---------- */
const Modal = {
  open(id) {
    const overlay = document.getElementById(id);
    if (overlay) {
      overlay.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  },

  close(id) {
    const overlay = document.getElementById(id);
    if (overlay) {
      overlay.classList.remove('active');
      document.body.style.overflow = '';
    }
  },

  closeAll() {
    document.querySelectorAll('.modal-overlay.active').forEach(m => {
      m.classList.remove('active');
    });
    document.body.style.overflow = '';
  }
};

/* ---------- Utility Functions ---------- */
const Utils = {
  /* Format date to readable string */
  formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  },

  /* Format date with time */
  formatDateTime(dateStr) {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  },

  /* Time ago */
  timeAgo(dateStr) {
    const now = new Date();
    const date = new Date(dateStr);
    const diff = Math.floor((now - date) / 1000);

    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + ' minutes ago';
    if (diff < 86400) return Math.floor(diff / 3600) + ' hours ago';
    if (diff < 604800) return Math.floor(diff / 86400) + ' days ago';
    return this.formatDate(dateStr);
  },

  /* Get status badge class */
  statusBadge(status) {
    const map = {
      'Operational': 'badge-green',
      'Issue Reported': 'badge-orange',
      'Maintenance': 'badge-yellow',
      'Out of Service': 'badge-red',
      'Disposed': 'badge-gray',
      'Reported': 'badge-orange',
      'Assigned': 'badge-blue',
      'Inspection Started': 'badge-cyan',
      'Resolved': 'badge-green',
      'Closed': 'badge-gray',
      'Reopened': 'badge-red'
    };
    return map[status] || 'badge-gray';
  },

  /* Get priority badge class */
  priorityBadge(priority) {
    const map = {
      'Low': 'badge-gray',
      'Medium': 'badge-yellow',
      'High': 'badge-orange',
      'Critical': 'badge-red'
    };
    return map[priority] || 'badge-gray';
  },

  /* Get condition badge class */
  conditionBadge(condition) {
    const map = {
      'Excellent': 'badge-green',
      'Good': 'badge-blue',
      'Fair': 'badge-yellow',
      'Poor': 'badge-orange',
      'Broken': 'badge-red'
    };
    return map[condition] || 'badge-gray';
  },

  /* Generate unique ID */
  generateId() {
    return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
  },

  /* Debounce function */
  debounce(fn, delay = 300) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  },

  /* Escape HTML */
  escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  /* Get URL parameter */
  getParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
  },

  /* Trigger file download */
  downloadFile(content, filename, type = 'application/json') {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  /* Copy text to clipboard */
  async copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* Fallback */
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    }
  },

  /* Check if date is overdue */
  isOverdue(dateStr) {
    if (!dateStr) return false;
    return new Date(dateStr) < new Date();
  },

  /* Days until date */
  daysUntil(dateStr) {
    if (!dateStr) return null;
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const target = new Date(dateStr);
    target.setHours(0, 0, 0, 0);
    return Math.ceil((target - now) / 86400000);
  }
};

/* ---------- Common Sidebar HTML Generator ---------- */
function getSidebarHTML() {
  const unreadCount = Storage.getUnreadCount();
  const issueCount = Storage.getIssues().filter(i => i.status !== 'Closed' && i.status !== 'Resolved').length;

  return `
    <div class="sidebar-header">
      <div class="sidebar-logo"><i class="fa-solid fa-qrcode"></i></div>
      <div class="sidebar-brand">
        <h1>MaintainIQ</h1>
        <span>Asset Platform</span>
      </div>
    </div>
    <nav class="sidebar-nav">
      <div class="nav-section-title">Main</div>
      <a href="index.html" class="nav-item">
        <i class="fa-solid fa-grid-2"></i>
        <span>Dashboard</span>
      </a>
      <a href="assets.html" class="nav-item">
        <i class="fa-solid fa-boxes-stacked"></i>
        <span>Assets</span>
      </a>
      <a href="assets.html?tab=issues" class="nav-item">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <span>Issues</span>
        ${issueCount > 0 ? `<span class="nav-badge">${issueCount}</span>` : ''}
      </a>
      <a href="assets.html?tab=history" class="nav-item">
        <i class="fa-solid fa-clock-rotate-left"></i>
        <span>History</span>
      </a>
      <a href="assets.html?tab=analytics" class="nav-item">
        <i class="fa-solid fa-chart-pie"></i>
        <span>Analytics</span>
      </a>
      <div class="nav-section-title">System</div>
      <a href="#" class="nav-item" onclick="openSettingsModal(); return false;">
        <i class="fa-solid fa-gear"></i>
        <span>Settings</span>
      </a>
    </nav>
    <div class="sidebar-footer">
      <button class="sidebar-toggle" id="sidebarToggle">
        <i class="fa-solid fa-chevron-left"></i>
        <span>Collapse</span>
      </button>
    </div>
  `;
}

/* ---------- Common Top Header HTML Generator ---------- */
function getTopHeaderHTML(title) {
  return `
    <div class="header-left">
      <button class="mobile-menu-btn" id="mobileMenuBtn">
        <i class="fa-solid fa-bars"></i>
      </button>
      <h2 class="page-title">${title}</h2>
    </div>
    <div class="header-right">
      <button class="theme-toggle-btn" id="themeToggle" title="Toggle Dark Mode">
        <i class="fa-solid fa-moon"></i>
      </button>
      <button class="header-btn" id="notifBtn" style="position:relative;">
        <i class="fa-solid fa-bell"></i>
        <span class="badge-dot" id="notifBadge" style="display:${Storage.getUnreadCount() > 0 ? 'block' : 'none'}"></span>
      </button>
      <div class="notifications-panel" id="notificationsPanel">
        <div class="notifications-header">
          <span style="font-size:14px;font-weight:700;color:var(--text);">Notifications</span>
          <button class="btn btn-sm btn-ghost" onclick="Storage.markAllNotificationsRead(); Notifications.render(); Notifications.updateBadge();">Mark all read</button>
        </div>
        <div class="notification-list"></div>
      </div>
    </div>
  `;
}

/* ---------- Settings Modal ---------- */
function openSettingsModal() {
  /* Create modal if not exists */
  let modal = document.getElementById('settingsModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'settingsModal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">Settings</h3>
          <button class="modal-close" onclick="Modal.close('settingsModal')"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Theme</label>
            <select class="form-select" id="settingTheme">
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;margin-top:20px;">
            <button class="btn btn-outline" onclick="exportData()"><i class="fa-solid fa-download"></i> Export All Data (JSON)</button>
            <button class="btn btn-outline" onclick="document.getElementById('importFileInput').click()"><i class="fa-solid fa-upload"></i> Import Data (JSON)</button>
            <input type="file" id="importFileInput" accept=".json" style="display:none" onchange="importData(event)">
            <hr style="border-color:var(--border);margin:8px 0;">
            <button class="btn btn-danger" onclick="resetDemoData()"><i class="fa-solid fa-rotate-left"></i> Reset Demo Data</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    /* Close on overlay click */
    modal.addEventListener('click', (e) => {
      if (e.target === modal) Modal.close('settingsModal');
    });
  }

  /* Set current theme value */
  const themeSelect = document.getElementById('settingTheme');
  if (themeSelect) {
    themeSelect.value = document.documentElement.getAttribute('data-theme') || 'light';
    themeSelect.onchange = () => {
      Theme.apply(themeSelect.value);
      Storage.saveSettings({ ...Storage.getSettings(), theme: themeSelect.value });
    };
  }

  Modal.open('settingsModal');
}

/* ---------- Export / Import Functions ---------- */
function exportData() {
  const json = Storage.exportJSON();
  Utils.downloadFile(json, 'maintainiq-backup-' + new Date().toISOString().split('T')[0] + '.json');
  Toast.success('Exported', 'Data exported successfully!');
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const result = Storage.importJSON(e.target.result);
    if (result.success) {
      Toast.success('Imported', result.message);
      setTimeout(() => window.location.reload(), 1000);
    } else {
      Toast.error('Error', result.message);
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function resetDemoData() {
  if (confirm('This will delete all current data and load demo data. Are you sure?')) {
    Storage.loadDemoData();
    Toast.success('Reset Complete', 'Demo data loaded successfully!');
    setTimeout(() => window.location.reload(), 1000);
  }
}

/* ---------- App Initialization ---------- */
function initApp() {
  /* ---- Auth Check ---- */
  var auth = null;
  try { auth = JSON.parse(localStorage.getItem('miq_auth')); } catch(e) {}

  if (!auth) {
    /* Not logged in — redirect to login */
    window.location.href = 'login.html';
    return;
  }

  /* ---- Initialize Data ---- */
  if (!Storage.isInitialized()) {
    Storage.loadDemoData();
  }

  /* ---- Apply Theme ---- */
  Theme.init();
  Toast.init();
  Sidebar.init();
  Notifications.init();
  Loading.hide();

  /* ---- Keyboard Shortcuts ---- */
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      Modal.closeAll();
      Notifications.close();
    }
  });
}

/* ---------- Print Asset Card ---------- */
function printAssetCard(code) {
  const asset = Storage.getAssetByCode(code);
  if (!asset) return;

  const history = Storage.getHistoryByAsset(code).slice(0, 5);
  const qrUrl = window.location.origin + window.location.pathname.replace('asset-details.html', 'public-asset.html') + '?id=' + code;

  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Asset Card - ${asset.name}</title>
      <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Poppins', sans-serif; padding: 40px; color: #0F172A; }
        .card { border: 2px solid #E2E8F0; border-radius: 16px; padding: 32px; max-width: 600px; margin: 0 auto; }
        .header { text-align: center; border-bottom: 2px solid #2563EB; padding-bottom: 20px; margin-bottom: 24px; }
        .header h1 { font-size: 20px; color: #2563EB; margin-bottom: 4px; }
        .header p { font-size: 12px; color: #94A3B8; }
        .asset-name { font-size: 22px; font-weight: 800; text-align: center; margin-bottom: 4px; }
        .asset-code { text-align: center; font-family: monospace; color: #64748B; font-size: 13px; margin-bottom: 24px; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 24px; }
        .field { padding: 10px; background: #F8FAFC; border-radius: 8px; }
        .field-label { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #94A3B8; font-weight: 600; margin-bottom: 2px; }
        .field-value { font-size: 14px; font-weight: 600; color: #0F172A; }
        .status { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
        .status.operational { background: #DCFCE7; color: #16A34A; }
        .status.maintenance { background: #FEF9C3; color: #A16207; }
        .status.out { background: #FEE2E2; color: #DC2626; }
        .status.issue { background: #FFEDD5; color: #EA580C; }
        .qr-section { text-align: center; margin-top: 20px; padding-top: 20px; border-top: 1px solid #E2E8F0; }
        .qr-placeholder { width: 120px; height: 120px; border: 2px dashed #CBD5E1; border-radius: 12px; display: flex; align-items: center; justify-content: center; margin: 0 auto 8px; color: #94A3B8; font-size: 12px; }
        .qr-url { font-size: 10px; color: #94A3B8; word-break: break-all; }
        .footer { text-align: center; margin-top: 24px; font-size: 10px; color: #94A3B8; }
        @media print { body { padding: 20px; } }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h1>MaintainIQ</h1>
          <p>AI Powered QR Maintenance Platform</p>
        </div>
        <div class="asset-name">${asset.name}</div>
        <div class="asset-code">${asset.code}</div>
        <div class="grid">
          <div class="field"><div class="field-label">Category</div><div class="field-value">${asset.category}</div></div>
          <div class="field"><div class="field-label">Location</div><div class="field-value">${asset.location}</div></div>
          <div class="field"><div class="field-label">Condition</div><div class="field-value">${asset.condition}</div></div>
          <div class="field"><div class="field-label">Technician</div><div class="field-value">${asset.technician || 'N/A'}</div></div>
          <div class="field"><div class="field-label">Last Service</div><div class="field-value">${Utils.formatDate(asset.lastService)}</div></div>
          <div class="field"><div class="field-label">Next Service</div><div class="field-value">${Utils.formatDate(asset.nextService)}</div></div>
        </div>
        <div style="text-align:center;">
          <span class="status ${asset.status === 'Operational' ? 'operational' : asset.status === 'Maintenance' ? 'maintenance' : asset.status === 'Out of Service' ? 'out' : 'issue'}">${asset.status}</span>
        </div>
        <div class="qr-section">
          <div class="qr-placeholder">QR Code</div>
          <div class="qr-url">${qrUrl}</div>
        </div>
        <div class="footer">Generated by MaintainIQ on ${new Date().toLocaleDateString()}</div>
      </div>
      <script>window.onload = function() { window.print(); }<\/script>
    </body>
    </html>
  `);
  printWindow.document.close();
}