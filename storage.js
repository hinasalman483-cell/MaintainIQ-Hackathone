/* ============================================
   MaintainIQ – LocalStorage Engine
   Handles all data persistence
   ============================================ */

const Storage = {
  // ---- Key Names ----
  KEYS: {
    ASSETS: 'miq_assets',
    ISSUES: 'miq_issues',
    HISTORY: 'miq_history',
    SETTINGS: 'miq_settings',
    NOTIFICATIONS: 'miq_notifications',
    INITIALIZED: 'miq_initialized'
  },

  // ---- Generic CRUD ----
  get(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('Storage get error:', e);
      return null;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('Storage set error:', e);
      return false;
    }
  },

  remove(key) {
    localStorage.removeItem(key);
  },

  // ---- Asset Methods ----
  getAssets() {
    return this.get(this.KEYS.ASSETS) || [];
  },

  saveAssets(assets) {
    this.set(this.KEYS.ASSETS, assets);
  },

  getAssetByCode(code) {
    return this.getAssets().find(a => a.code === code) || null;
  },

  addAsset(asset) {
    const assets = this.getAssets();
    /* Duplicate check */
    if (assets.find(a => a.code === asset.code)) {
      return { success: false, message: 'Asset code already exists!' };
    }
    asset.createdAt = new Date().toISOString();
    asset.updatedAt = new Date().toISOString();
    assets.push(asset);
    this.saveAssets(assets);
    return { success: true, message: 'Asset created successfully!' };
  },

  updateAsset(code, updates) {
    const assets = this.getAssets();
    const index = assets.findIndex(a => a.code === code);
    if (index === -1) return { success: false, message: 'Asset not found!' };
    assets[index] = { ...assets[index], ...updates, updatedAt: new Date().toISOString() };
    this.saveAssets(assets);
    return { success: true, message: 'Asset updated!' };
  },

  deleteAsset(code) {
    const assets = this.getAssets().filter(a => a.code !== code);
    this.saveAssets(assets);
    /* Also delete related issues */
    const issues = this.getIssues().filter(i => i.assetCode !== code);
    this.saveIssues(issues);
    return { success: true, message: 'Asset deleted!' };
  },

  // ---- Issue Methods ----
  getIssues() {
    return this.get(this.KEYS.ISSUES) || [];
  },

  saveIssues(issues) {
    this.set(this.KEYS.ISSUES, issues);
  },

  getIssueByNumber(number) {
    return this.getIssues().find(i => i.number === number) || null;
  },

  getIssuesByAsset(code) {
    return this.getIssues().filter(i => i.assetCode === code);
  },

  addIssue(issue) {
    const issues = this.getIssues();
    issue.number = 'ISS-' + String(issues.length + 1).padStart(4, '0');
    issue.createdAt = new Date().toISOString();
    issue.updatedAt = new Date().toISOString();
    issue.status = 'Reported';
    issues.push(issue);
    this.saveIssues(issues);
    /* Update asset status */
    this.updateAsset(issue.assetCode, { status: 'Issue Reported' });
    return { success: true, message: 'Issue reported!', number: issue.number };
  },

  updateIssue(number, updates) {
    const issues = this.getIssues();
    const index = issues.findIndex(i => i.number === number);
    if (index === -1) return { success: false, message: 'Issue not found!' };
    issues[index] = { ...issues[index], ...updates, updatedAt: new Date().toISOString() };
    this.saveIssues(issues);
    return { success: true, message: 'Issue updated!' };
  },

  // ---- History Methods ----
  getHistory() {
    return this.get(this.KEYS.HISTORY) || [];
  },

  saveHistory(history) {
    this.set(this.KEYS.HISTORY, history);
  },

  addHistory(entry) {
    const history = this.getHistory();
    entry.id = 'HIS-' + Date.now();
    entry.date = new Date().toISOString();
    history.unshift(entry); /* Newest first */
    /* Keep max 500 entries */
    if (history.length > 500) history.length = 500;
    this.saveHistory(history);
  },

  getHistoryByAsset(code) {
    return this.getHistory().filter(h => h.assetCode === code);
  },

  getHistoryByIssue(number) {
    return this.getHistory().filter(h => h.issueNumber === number);
  },

  // ---- Notification Methods ----
  getNotifications() {
    return this.get(this.KEYS.NOTIFICATIONS) || [];
  },

  saveNotifications(notifications) {
    this.set(this.KEYS.NOTIFICATIONS, notifications);
  },

  addNotification(notif) {
    const notifications = this.getNotifications();
    notif.id = 'N-' + Date.now();
    notif.date = new Date().toISOString();
    notif.read = false;
    notifications.unshift(notif);
    if (notifications.length > 50) notifications.length = 50;
    this.saveNotifications(notifications);
  },

  markNotificationRead(id) {
    const notifications = this.getNotifications();
    const n = notifications.find(n => n.id === id);
    if (n) n.read = true;
    this.saveNotifications(notifications);
  },

  markAllNotificationsRead() {
    const notifications = this.getNotifications();
    notifications.forEach(n => n.read = true);
    this.saveNotifications(notifications);
  },

  getUnreadCount() {
    return this.getNotifications().filter(n => !n.read).length;
  },

  // ---- Settings Methods ----
  getSettings() {
    return this.get(this.KEYS.SETTINGS) || {
      theme: 'light',
      currency: 'USD'
    };
  },

  saveSettings(settings) {
    this.set(this.KEYS.SETTINGS, settings);
  },

  // ---- Reset / Initialize ----
  isInitialized() {
    return this.get(this.KEYS.INITIALIZED) === true;
  },

  markInitialized() {
    this.set(this.KEYS.INITIALIZED, true);
  },

  clearAll() {
    Object.values(this.KEYS).forEach(key => this.remove(key));
  },

  // ---- Default Demo Data ----
  loadDemoData() {
    this.clearAll();

    const now = new Date();
    const daysAgo = (d) => new Date(now.getTime() - d * 86400000).toISOString().split('T')[0];
    const daysLater = (d) => new Date(now.getTime() + d * 86400000).toISOString().split('T')[0];

    const defaultAssets = [
      {
        code: 'AST-0001',
        name: 'Epson Projector X51',
        category: 'Electronics',
        location: 'Conference Room A',
        condition: 'Good',
        status: 'Operational',
        technician: 'Rahul Sharma',
        lastService: daysAgo(15),
        nextService: daysLater(15),
        createdAt: daysAgo(90) + 'T10:00:00.000Z',
        updatedAt: daysAgo(15) + 'T10:00:00.000Z'
      },
      {
        code: 'AST-0002',
        name: 'Daikin Air Conditioner',
        category: 'HVAC',
        location: 'Server Room',
        condition: 'Excellent',
        status: 'Operational',
        technician: 'Priya Patel',
        lastService: daysAgo(10),
        nextService: daysLater(20),
        createdAt: daysAgo(120) + 'T10:00:00.000Z',
        updatedAt: daysAgo(10) + 'T10:00:00.000Z'
      },
      {
        code: 'AST-0003',
        name: 'Voltas Water Cooler',
        category: 'Appliances',
        location: 'Pantry - Floor 2',
        condition: 'Fair',
        status: 'Maintenance',
        technician: 'Amit Kumar',
        lastService: daysAgo(30),
        nextService: daysAgo(5),
        createdAt: daysAgo(200) + 'T10:00:00.000Z',
        updatedAt: daysAgo(3) + 'T10:00:00.000Z'
      },
      {
        code: 'AST-0004',
        name: 'Hikvision CCTV Camera',
        category: 'Security',
        location: 'Main Entrance',
        condition: 'Good',
        status: 'Operational',
        technician: 'Sneha Verma',
        lastService: daysAgo(7),
        nextService: daysLater(23),
        createdAt: daysAgo(180) + 'T10:00:00.000Z',
        updatedAt: daysAgo(7) + 'T10:00:00.000Z'
      },
      {
        code: 'AST-0005',
        name: 'HP LaserJet Printer',
        category: 'Electronics',
        location: 'Admin Office',
        condition: 'Poor',
        status: 'Out of Service',
        technician: 'Rahul Sharma',
        lastService: daysAgo(45),
        nextService: daysAgo(15),
        createdAt: daysAgo(300) + 'T10:00:00.000Z',
        updatedAt: daysAgo(2) + 'T10:00:00.000Z'
      },
      {
        code: 'AST-0006',
        name: 'Dell UPS 3KVA',
        category: 'Electronics',
        location: 'Server Room',
        condition: 'Excellent',
        status: 'Operational',
        technician: 'Amit Kumar',
        lastService: daysAgo(5),
        nextService: daysLater(25),
        createdAt: daysAgo(150) + 'T10:00:00.000Z',
        updatedAt: daysAgo(5) + 'T10:00:00.000Z'
      },
      {
        code: 'AST-0007',
        name: 'Fire Extinguisher ABC',
        category: 'Safety',
        location: 'Corridor - Floor 1',
        condition: 'Good',
        status: 'Operational',
        technician: 'Sneha Verma',
        lastService: daysAgo(20),
        nextService: daysLater(70),
        createdAt: daysAgo(250) + 'T10:00:00.000Z',
        updatedAt: daysAgo(20) + 'T10:00:00.000Z'
      }
    ];

    this.saveAssets(defaultAssets);

    /* Demo Issues */
    const defaultIssues = [
      {
        number: 'ISS-0001',
        assetCode: 'AST-0005',
        title: 'Paper Jam Frequent',
        description: 'Printer jams paper every 5-10 pages. Roller seems worn out.',
        priority: 'Medium',
        category: 'Mechanical',
        reporterName: 'Vikram Singh',
        reporterEmail: 'vikram@company.com',
        status: 'Maintenance',
        createdAt: daysAgo(2) + 'T09:00:00.000Z',
        updatedAt: daysAgo(1) + 'T14:00:00.000Z',
        maintenance: {
          notes: 'Roller replacement needed. Parts ordered.',
          partsReplaced: 'Pickup Roller',
          cost: 45,
          completionDate: null
        }
      },
      {
        number: 'ISS-0002',
        assetCode: 'AST-0003',
        title: 'Water Not Cooling',
        description: 'Water cooler compressor not working. Water stays at room temperature.',
        priority: 'High',
        category: 'Electrical',
        reporterName: 'Anita Desai',
        reporterEmail: 'anita@company.com',
        status: 'Inspection Started',
        createdAt: daysAgo(3) + 'T11:00:00.000Z',
        updatedAt: daysAgo(1) + 'T10:00:00.000Z',
        maintenance: null
      }
    ];

    this.saveIssues(defaultIssues);

    /* Demo History */
    const defaultHistory = [
      { id: 'HIS-001', assetCode: 'AST-0005', issueNumber: 'ISS-0001', actor: 'Vikram Singh', action: 'Issue Reported', details: 'Paper jam issue reported', date: daysAgo(2) + 'T09:00:00.000Z' },
      { id: 'HIS-002', assetCode: 'AST-0005', issueNumber: 'ISS-0001', actor: 'System', action: 'Status Changed', details: 'Asset status changed to Issue Reported', date: daysAgo(2) + 'T09:00:00.000Z' },
      { id: 'HIS-003', assetCode: 'AST-0005', issueNumber: 'ISS-0001', actor: 'Rahul Sharma', action: 'Issue Assigned', details: 'Assigned to technician Rahul Sharma', date: daysAgo(1) + 'T10:00:00.000Z' },
      { id: 'HIS-004', assetCode: 'AST-0005', issueNumber: 'ISS-0001', actor: 'Rahul Sharma', action: 'Inspection Started', details: 'Technician started inspection', date: daysAgo(1) + 'T12:00:00.000Z' },
      { id: 'HIS-005', assetCode: 'AST-0005', issueNumber: 'ISS-0001', actor: 'Rahul Sharma', action: 'Maintenance Started', details: 'Parts ordered. Roller replacement scheduled.', date: daysAgo(1) + 'T14:00:00.000Z' },
      { id: 'HIS-006', assetCode: 'AST-0003', issueNumber: 'ISS-0002', actor: 'Anita Desai', action: 'Issue Reported', details: 'Water not cooling issue reported', date: daysAgo(3) + 'T11:00:00.000Z' },
      { id: 'HIS-007', assetCode: 'AST-0003', issueNumber: 'ISS-0002', actor: 'System', action: 'Status Changed', details: 'Asset status changed to Issue Reported', date: daysAgo(3) + 'T11:00:00.000Z' },
      { id: 'HIS-008', assetCode: 'AST-0003', issueNumber: 'ISS-0002', actor: 'Amit Kumar', action: 'Inspection Started', details: 'Technician dispatched for inspection', date: daysAgo(1) + 'T10:00:00.000Z' },
      { id: 'HIS-009', assetCode: 'AST-0001', issueNumber: null, actor: 'Rahul Sharma', action: 'Service Completed', details: 'Regular maintenance service completed', date: daysAgo(15) + 'T10:00:00.000Z' },
      { id: 'HIS-010', assetCode: 'AST-0004', issueNumber: null, actor: 'Sneha Verma', action: 'Service Completed', details: 'Camera lens cleaning and alignment check', date: daysAgo(7) + 'T10:00:00.000Z' },
      { id: 'HIS-011', assetCode: 'AST-0006', issueNumber: null, actor: 'Amit Kumar', action: 'Service Completed', details: 'Battery backup test and cleaning', date: daysAgo(5) + 'T10:00:00.000Z' },
      { id: 'HIS-012', assetCode: 'AST-0002', issueNumber: null, actor: 'Priya Patel', action: 'Service Completed', details: 'Filter cleaning and gas level check', date: daysAgo(10) + 'T10:00:00.000Z' }
    ];

    this.saveHistory(defaultHistory);

    /* Demo Notifications */
    const defaultNotifications = [
      { id: 'N-001', text: 'HP LaserJet Printer maintenance is in progress', date: daysAgo(1) + 'T14:00:00.000Z', read: false },
      { id: 'N-002', text: 'Water Cooler inspection started by Amit Kumar', date: daysAgo(1) + 'T10:00:00.000Z', read: false },
      { id: 'N-003', text: 'Dell UPS service completed successfully', date: daysAgo(5) + 'T10:00:00.000Z', read: true },
      { id: 'N-004', text: 'New issue reported for HP Printer', date: daysAgo(2) + 'T09:00:00.000Z', read: true }
    ];

    this.saveNotifications(defaultNotifications);

    this.markInitialized();
  },

  // ---- Export / Import ----
  exportJSON() {
    const data = {
      assets: this.getAssets(),
      issues: this.getIssues(),
      history: this.getHistory(),
      notifications: this.getNotifications(),
      settings: this.getSettings(),
      exportedAt: new Date().toISOString()
    };
    return JSON.stringify(data, null, 2);
  },

  importJSON(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (data.assets) this.saveAssets(data.assets);
      if (data.issues) this.saveIssues(data.issues);
      if (data.history) this.saveHistory(data.history);
      if (data.notifications) this.saveNotifications(data.notifications);
      if (data.settings) this.saveSettings(data.settings);
      return { success: true, message: 'Data imported successfully!' };
    } catch (e) {
      return { success: false, message: 'Invalid JSON file!' };
    }
  }
};