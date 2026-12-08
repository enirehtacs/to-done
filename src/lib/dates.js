// Date helpers. Dates are stored as "YYYY-MM-DD" strings in local time.
export const DAY = 86400000;
const WD = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const MO = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export function iso(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export function today0() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
export function todayIso() { return iso(today0()); }
export function rel(n) { const d = today0(); d.setDate(d.getDate() + n); return iso(d); }
export function toDate(s) { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
export function diffDays(due) { if (!due) return null; return Math.round((toDate(due) - today0()) / DAY); }
export function fmt(due) { return toDate(due).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); }
export function shortD(due) { return toDate(due).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }
export function weekday(due, style = 'short') { return toDate(due).toLocaleDateString('en-GB', { weekday: style }); }

export function dueText(due) {
  const n = diffDays(due);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n > 1 && n < 7) return fmt(due);
  return fmt(due);
}

// Label + colours for a task's date chip.
export function dueChip(task) {
  if (task.done) {
    const d = task.doneAt || todayIso();
    return { label: d === todayIso() ? 'Done today' : 'Done ' + shortD(d), tone: 'done' };
  }
  if (!task.due) return { label: 'No date', tone: 'none' };
  const n = diffDays(task.due);
  if (n < 0) return { label: n === -1 ? 'Yesterday' : -n + 'd overdue', tone: 'overdue' };
  if (n === 0) return { label: 'Today', tone: 'today' };
  if (n === 1) return { label: 'Tomorrow', tone: 'later' };
  if (n < 7) return { label: weekday(task.due), tone: 'later' };
  return { label: shortD(task.due), tone: 'later' };
}

// "Call contractor fri" -> { text: "Call contractor", due: <next Friday> }
export function parseQuick(raw) {
  let s = (raw || '').trim();
  const low = s.toLowerCase();
  let due = '';
  const tryEnd = (re, fn) => {
    if (due) return;
    const m = low.match(re);
    if (m) { const d = fn(m); if (d) { due = d; s = s.slice(0, m.index).trim(); } }
  };
  tryEnd(/\s*\b(?:by |on )?(today|tdy|tonight)$/, () => rel(0));
  tryEnd(/\s*\b(?:by |on )?(tomorrow|tmrw|tmr|tml)$/, () => rel(1));
  tryEnd(/\s*\bnext week$/, () => rel(7));
  tryEnd(/\s*\bin (\d{1,3}) ?(?:d|days?)$/, (m) => rel(+m[1]));
  tryEnd(/\s*\bin (\d{1,2}) ?(?:w|wks?|weeks?)$/, (m) => rel(7 * m[1]));
  tryEnd(/\s*\b(?:by |on |this )?(sun|mon|tue|wed|thu|fri|sat)[a-z]*$/, (m) => {
    let n = (WD.indexOf(m[1]) - today0().getDay() + 7) % 7;
    if (n === 0) n = 7;
    return rel(n);
  });
  tryEnd(/\s*\b(?:by |on )?(\d{1,2}) ?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/, (m) => {
    const t = today0();
    const mo = MO.indexOf(m[2]);
    let d = new Date(t.getFullYear(), mo, +m[1]);
    if (d < t) d = new Date(t.getFullYear() + 1, mo, +m[1]);
    return iso(d);
  });
  if (!s) { s = (raw || '').trim(); due = ''; }
  return { text: s, due };
}
