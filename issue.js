/* ============================================
   MaintainIQ – Issue Workflow & AI Triage
   Status changes, AI suggestions, Maintenance
   ============================================ */

const IssueManager = {

  /* ---- Issue Status Workflow ---- */
  statuses: [
    'Reported',
    'Assigned',
    'Inspection Started',
    'Maintenance',
    'Resolved',
    'Closed',
    'Reopened'
  ],

  /* Get next possible statuses */
  getNextStatuses(currentStatus) {
    const map = {
      'Reported': ['Assigned', 'Closed'],
      'Assigned': ['Inspection Started', 'Closed'],
      'Inspection Started': ['Maintenance', 'Assigned', 'Closed'],
      'Maintenance': ['Resolved', 'Inspection Started'],
      'Resolved': ['Closed', 'Reopened'],
      'Closed': ['Reopened'],
      'Reopened': ['Assigned', 'Inspection Started', 'Closed']
    };
    return map[currentStatus] || [];
  },

  /* Change issue status */
  changeStatus(issueNumber, newStatus, actor = 'System') {
    const issue = Storage.getIssueByNumber(issueNumber);
    if (!issue) {
      Toast.error('Error', 'Issue not found!');
      return false;
    }

    const oldStatus = issue.status;
    Storage.updateIssue(issueNumber, { status: newStatus });

    /* Log history */
    HistoryManager.logStatusChange(issue.assetCode, issueNumber, oldStatus, newStatus, actor);

    /* If resolved or closed, check if asset can go back to operational */
    if (newStatus === 'Resolved' || newStatus === 'Closed') {
      const openIssues = Storage.getIssuesByAsset(issue.assetCode)
        .filter(i => i.number !== issueNumber && i.status !== 'Closed' && i.status !== 'Resolved');

      if (openIssues.length === 0) {
        Storage.updateAsset(issue.assetCode, { status: 'Operational' });
        HistoryManager.logStatusChange(issue.assetCode, null, 'Issue Reported', 'Operational', 'System');
      }
    }

    /* If reopened, set asset to Issue Reported */
    if (newStatus === 'Reopened') {
      Storage.updateAsset(issue.assetCode, { status: 'Issue Reported' });
    }

    Storage.addNotification({ text: `Issue ${issueNumber} status changed: ${oldStatus} → ${newStatus}` });
    Toast.info('Status Updated', `${issueNumber} is now "${newStatus}"`);

    return true;
  },

  /* ---- Complete Maintenance & Resolve Issue ---- */
  resolveWithMaintenance(issueNumber, data, actor = 'Technician') {
    const issue = Storage.getIssueByNumber(issueNumber);
    if (!issue) {
      Toast.error('Error', 'Issue not found!');
      return false;
    }

    /* Validate cost */
    if (data.cost !== undefined && data.cost !== '' && Number(data.cost) < 0) {
      Toast.error('Invalid Cost', 'Cost cannot be negative.');
      return false;
    }

    const maintenance = {
      notes: data.notes || '',
      partsReplaced: data.partsReplaced || '',
      cost: data.cost ? Number(data.cost) : 0,
      completionDate: data.completionDate || new Date().toISOString().split('T')[0],
      evidence: data.evidence || ''
    };

    /* Update issue */
    Storage.updateIssue(issueNumber, {
      status: 'Resolved',
      maintenance: maintenance
    });

    /* Log history */
    HistoryManager.logMaintenanceCompleted(issue.assetCode, issueNumber, maintenance, actor);

    /* Check if asset can go operational */
    const openIssues = Storage.getIssuesByAsset(issue.assetCode)
      .filter(i => i.number !== issueNumber && i.status !== 'Closed' && i.status !== 'Resolved');

    if (openIssues.length === 0) {
      Storage.updateAsset(issue.assetCode, { status: 'Operational' });
      HistoryManager.logStatusChange(issue.assetCode, null, issue.status, 'Operational', 'System');
    }

    Storage.addNotification({
      text: `Issue ${issueNumber} resolved. Maintenance completed by ${actor}.`
    });

    Toast.success('Issue Resolved', `${issueNumber} has been resolved and asset updated.`);
    return true;
  },

  /* ---- AI Triage Engine (Simulated) ---- */
  analyzeDescription(text) {
    if (!text || text.trim().length < 5) return null;

    const lower = text.toLowerCase().trim();

    /* Keyword-based rules engine */
    const rules = [
      {
        keywords: ['flicker', 'flickering', 'blinking', 'dim', 'flashing'],
        title: 'Display Flickering',
        priority: 'High',
        category: 'Electrical',
        causes: ['Loose HDMI/VGA cable', 'Power supply instability', 'Cable damage', 'Lamp/bulb worn out', 'GPU/processing issue'],
        checks: ['Inspect and reseat all video cables', 'Restart the device completely', 'Check power outlet stability', 'Test with different input source']
      },
      {
        keywords: ['not cooling', 'warm', 'hot', 'temperature', 'compressor', 'refrigerant'],
        title: 'Cooling Failure',
        priority: 'High',
        category: 'Mechanical',
        causes: ['Compressor failure', 'Refrigerant leak', 'Thermostat malfunction', 'Dirty condenser coils', 'Fan motor failure'],
        checks: ['Check thermostat settings', 'Clean condenser coils', 'Listen for compressor hum', 'Check for refrigerant leaks', 'Inspect fan operation']
      },
      {
        keywords: ['jam', 'jammed', 'paper jam', 'stuck', 'not feeding'],
        title: 'Paper Jam',
        priority: 'Medium',
        category: 'Mechanical',
        causes: ['Worn pickup roller', 'Misaligned paper tray', 'Damaged paper', 'Foreign object inside', 'Worn separation pad'],
        checks: ['Open all panels and remove stuck paper', 'Check paper tray alignment', 'Inspect rollers for wear', 'Use fresh, dry paper', 'Blow out dust with compressed air']
      },
      {
        keywords: ['noise', 'loud', 'rattling', 'squeaking', 'grinding', 'buzzing'],
        title: 'Unusual Noise',
        priority: 'Medium',
        category: 'Mechanical',
        causes: ['Loose components', 'Worn bearings', 'Debris in fan', 'Unbalanced rotating part', 'Vibration from mounting'],
        checks: ['Identify noise source location', 'Check for loose screws/bolts', 'Inspect moving parts', 'Check mounting stability', 'Lubricate if applicable']
      },
      {
        keywords: ['leak', 'leaking', 'water', 'drip', 'dripping'],
        title: 'Fluid Leak Detected',
        priority: 'High',
        category: 'Plumbing',
        causes: ['Damaged seal/gasket', 'Cracked housing', 'Loose connection', 'Clogged drain', 'Corroded pipe'],
        checks: ['Identify leak source', 'Tighten all connections', 'Inspect seals and gaskets', 'Check for cracks', 'Clear any blockages']
      },
      {
        keywords: ['not turning on', 'won\'t start', 'dead', 'no power', 'power off'],
        title: 'Power Failure',
        priority: 'Critical',
        category: 'Electrical',
        causes: ['Power cable disconnected', 'Blown fuse', 'Failed power supply unit', 'Tripped circuit breaker', 'Internal short circuit'],
        checks: ['Verify power cable is connected', 'Check circuit breaker', 'Test power outlet with another device', 'Inspect fuse condition', 'Check power switch']
      },
      {
        keywords: ['broken', 'cracked', 'shattered', 'damaged', 'smashed'],
        title: 'Physical Damage',
        priority: 'High',
        category: 'Structural',
        causes: ['Impact damage', 'Wear and tear', 'Material fatigue', 'Improper handling', 'Environmental stress'],
        checks: ['Document damage with photos', 'Assess if repairable', 'Check for safety hazards', 'Secure area around asset', 'Determine replacement cost']
      },
      {
        keywords: ['slow', 'lag', 'freezing', 'hanging', 'unresponsive'],
        title: 'Performance Degradation',
        priority: 'Medium',
        category: 'Software',
        causes: ['Insufficient RAM/storage', 'Malware infection', 'Too many background processes', 'Outdated software', 'Overheating'],
        checks: ['Restart the device', 'Check disk space and RAM usage', 'Run antivirus scan', 'Update software/drivers', 'Monitor temperature']
      },
      {
        keywords: ['camera', 'not recording', 'blurry', 'blind spot', 'night vision'],
        title: 'Camera Malfunction',
        priority: 'High',
        category: 'Electrical',
        causes: ['Lens obstruction/dirt', 'IR LED failure', 'Network connectivity issue', 'Firmware corruption', 'Hardware failure'],
        checks: ['Clean camera lens', 'Check network connection', 'Restart camera/NVR', 'Update firmware', 'Test night vision mode']
      },
      {
        keywords: ['print', 'printing', 'print quality', 'lines', 'streaks', 'faded'],
        title: 'Print Quality Issue',
        priority: 'Medium',
        category: 'Mechanical',
        causes: ['Low toner/ink', 'Dirty print head', 'Worn drum unit', 'Incorrect paper type', 'Fuser roller damage'],
        checks: ['Check toner/ink levels', 'Run print head cleaning', 'Inspect drum unit', 'Try different paper', 'Print a test page']
      }
    ];

    /* Find matching rule */
    for (const rule of rules) {
      const matched = rule.keywords.some(kw => lower.includes(kw));
      if (matched) {
        return {
          title: rule.title,
          priority: rule.priority,
          category: rule.category,
          causes: rule.causes,
          checks: rule.checks
        };
      }
    }

    /* Default fallback */
    return {
      title: 'Maintenance Required',
      priority: 'Medium',
      category: 'Other',
      causes: ['To be determined upon inspection'],
      checks: ['Perform visual inspection', 'Check asset documentation', 'Test basic functionality']
    };
  }
};

/* ---------- AI Triage Handler (for Report Issue Form) ---------- */
let triageDebounce = null;

function handleAITriage(description) {
  clearTimeout(triageDebounce);

  const box = document.getElementById('aiTriageBox');
  if (!box) return;

  if (description.trim().length < 8) {
    box.classList.add('hidden');
    return;
  }

  triageDebounce = setTimeout(() => {
    const result = IssueManager.analyzeDescription(description);
    if (!result) {
      box.classList.add('hidden');
      return;
    }

    /* Populate suggestion fields */
    document.getElementById('aiSuggestions').innerHTML = `
      <div class="ai-suggestion-item">
        <div class="ai-suggestion-label">Suggested Title</div>
        <div class="ai-suggestion-value">${result.title}</div>
      </div>
      <div class="ai-suggestion-item">
        <div class="ai-suggestion-label">Priority</div>
        <div class="ai-suggestion-value"><span class="badge ${Utils.priorityBadge(result.priority)}">${result.priority}</span></div>
      </div>
      <div class="ai-suggestion-item">
        <div class="ai-suggestion-label">Category</div>
        <div class="ai-suggestion-value">${result.category}</div>
      </div>
      <div class="ai-suggestion-item">
        <div class="ai-suggestion-label">Confidence</div>
        <div class="ai-suggestion-value" style="color:var(--green);">High</div>
      </div>
    `;

    document.getElementById('aiCauses').innerHTML = result.causes.map(c => `<li>${c}</li>`).join('');
    document.getElementById('aiChecks').innerHTML = result.checks.map(c => `<li>${c}</li>`).join('');

    /* Auto-fill form fields (user can edit) */
    const titleInput = document.getElementById('issueTitle');
    const prioritySelect = document.getElementById('issuePriority');
    const categorySelect = document.getElementById('issueCategory');

    if (titleInput && !titleInput.value) titleInput.value = result.title;
    if (prioritySelect) prioritySelect.value = result.priority;
    if (categorySelect) categorySelect.value = result.category;

    box.classList.remove('hidden');
  }, 600);
}