import { emptyData, isUntouchedStarter, stripTasks } from './data.js';

const KEY = 'todone.v1';
const UI_KEY = 'todone.ui.v1';

// scope = the signed-in person's id (email login), or none for this browser only.
export function loadData(scope, fallback = emptyData) {
  try {
    const raw = localStorage.getItem(scope ? KEY + '.' + scope : KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && Array.isArray(d.pages)) {
        const clean = d.sample ? stripTasks(d) : d;
        return isUntouchedStarter(clean) ? emptyData() : clean;
      }
    }
  } catch { /* ignore */ }
  return typeof fallback === 'function' ? fallback() : fallback;
}

export function saveData(data, scope) {
  try { localStorage.setItem(scope ? KEY + '.' + scope : KEY, JSON.stringify(data)); } catch { /* storage full or blocked */ }
}

export function loadUi() {
  try { return JSON.parse(localStorage.getItem(UI_KEY)) || {}; } catch { return {}; }
}
export function saveUi(ui) {
  try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch { /* ignore */ }
}

export async function exportBackup(data) {
  const filename = 'to-done-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  // Inside a Claude artifact, downloads go through the host.
  if (window.claude && typeof window.claude.use === 'function') {
    try {
      const dl = await window.claude.use('downloads');
      if (dl) { await dl.save({ filename, data: JSON.stringify(data, null, 2) }); return; }
    } catch { /* fall through to a normal download */ }
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function readBackup(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!d || !Array.isArray(d.pages)) throw new Error('Not a to done. backup');
        resolve(d);
      } catch (e) { reject(e); }
    };
    r.onerror = () => reject(r.error);
    r.readAsText(file);
  });
}

// Bookkeeping for sync: when this device last changed its copy, and when that copy last reached the account.
export function getStamp(scope, name) {
  try { return Number(localStorage.getItem(KEY + '.' + scope + '.' + name)) || 0; } catch { return 0; }
}
export function setStamp(scope, name, value) {
  try { localStorage.setItem(KEY + '.' + scope + '.' + name, String(value)); } catch { /* ignore */ }
}

// Before one copy replaces another, the replaced one is kept here so it can be brought back.
export function saveSafety(scope, data, label) {
  try { localStorage.setItem(KEY + '.' + scope + '.safety', JSON.stringify({ at: Date.now(), label, data })); } catch { /* ignore */ }
}
export function loadSafety(scope) {
  try { return JSON.parse(localStorage.getItem(KEY + '.' + scope + '.safety')); } catch { return null; }
}
