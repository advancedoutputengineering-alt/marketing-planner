(function () {
  'use strict';

  // ── Storage key ──
  const STORAGE_KEY = 'marketing-planner-data';

  // ── All saveable field IDs ──
  const FIELD_IDS = [
    // Overview
    'companyName', 'industry', 'marketType', 'geoScope',
    'usp', 'competitors', 'strengths', 'weaknesses', 'opportunities', 'threats',
    // Audience
    'personaName', 'ageRange', 'gender', 'income', 'education',
    'location', 'jobTitle', 'painPoints', 'values', 'onlinePresence',
    'secondaryPersona', 'secondaryAge', 'secondaryDiff',
    // Goals
    'goal1', 'goal2', 'goal3', 'goal4',
    'kpiAwareness', 'kpiEngagement', 'kpiConversion', 'kpiRetention', 'kpiRevenue',
    'budget',
    // Channels
    'primaryChannels', 'secondaryChannels', 'channelRationale',
    // Strategy
    'primaryStrategy', 'positioning', 'contentPillars',
    // Action
    'strategyLead', 'contentCreators', 'paidMedia', 'analytics',
    'weeklyCheckins', 'monthlyDives', 'quarterlyReviews'
  ];

  // ── Tab navigation ──
  const tabs = document.querySelectorAll('.tab-bar button');
  const sections = document.querySelectorAll('.section');

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) { t.classList.remove('active'); });
      sections.forEach(function (s) { s.classList.remove('active'); });
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // ── Checklist progress ──
  var checklist = document.getElementById('checklist');
  var progressFill = document.getElementById('progressFill');
  var progressText = document.getElementById('progressText');

  function updateProgress() {
    var items = checklist.querySelectorAll('li');
    var checked = checklist.querySelectorAll('input:checked').length;
    var total = items.length;
    var pct = Math.round((checked / total) * 100);
    progressFill.style.width = pct + '%';
    progressText.textContent = checked + ' of ' + total + ' completed';
    items.forEach(function (li) {
      li.classList.toggle('done', li.querySelector('input').checked);
    });
  }

  checklist.addEventListener('change', function () {
    updateProgress();
    autoSave();
  });

  // ── Auto-save with debounce ──
  var saveTimer = null;
  var saveIndicator = document.createElement('div');
  saveIndicator.className = 'save-indicator';
  saveIndicator.textContent = 'Saved';
  document.body.appendChild(saveIndicator);

  function showSaved() {
    saveIndicator.classList.add('visible');
    setTimeout(function () {
      saveIndicator.classList.remove('visible');
    }, 1500);
  }

  function collectData() {
    var data = {};
    FIELD_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) data[id] = el.value;
    });
    // Checklist states
    var checks = [];
    checklist.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
      checks.push(cb.checked);
    });
    data._checklist = checks;
    data._savedAt = new Date().toISOString();
    return data;
  }

  function applyData(data) {
    FIELD_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && data[id] !== undefined) el.value = data[id];
    });
    if (data._checklist) {
      var boxes = checklist.querySelectorAll('input[type="checkbox"]');
      data._checklist.forEach(function (val, i) {
        if (boxes[i]) boxes[i].checked = val;
      });
      updateProgress();
    }
  }

  function autoSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var data = collectData();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        showSaved();
      } catch (e) {
        // localStorage full or unavailable — silent fail
      }
    }, 600);
  }

  // Listen for input on all form fields
  document.querySelectorAll('input, textarea, select').forEach(function (el) {
    el.addEventListener('input', autoSave);
    el.addEventListener('change', autoSave);
  });

  // ── Load from localStorage on startup ──
  function loadFromStorage() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var data = JSON.parse(raw);
        applyData(data);
      }
    } catch (e) {
      // corrupt data — ignore
    }
  }

  loadFromStorage();

  // ── Export as JSON file ──
  document.getElementById('exportJSON').addEventListener('click', function () {
    var data = collectData();
    var companyName = data.companyName || 'marketing-plan';
    var filename = companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-strategy.json';
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  });

  // ── Load from JSON file ──
  var fileInput = document.getElementById('fileInput');

  document.getElementById('loadJSON').addEventListener('click', function () {
    fileInput.click();
  });

  fileInput.addEventListener('change', function (e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      try {
        var data = JSON.parse(ev.target.result);
        applyData(data);
        // Also save to localStorage
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        showSaved();
      } catch (err) {
        alert('Could not load file. Make sure it is a valid JSON plan file.');
      }
    };
    reader.readAsText(file);
    fileInput.value = '';
  });

  // ── Print / PDF ──
  document.getElementById('exportPrint').addEventListener('click', function () {
    // Temporarily show all sections for printing
    sections.forEach(function (s) { s.style.display = 'block'; });
    window.print();
    // Restore tab state after print dialog closes
    setTimeout(function () {
      sections.forEach(function (s) { s.style.display = ''; });
    }, 500);
  });

  // ── Clear all ──
  document.getElementById('clearAll').addEventListener('click', function () {
    if (!confirm('Clear all fields? This cannot be undone.')) return;
    FIELD_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        if (el.tagName === 'SELECT') el.selectedIndex = 0;
        else el.value = '';
      }
    });
    checklist.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
      cb.checked = false;
    });
    updateProgress();
    localStorage.removeItem(STORAGE_KEY);
    showSaved();
  });

})();
