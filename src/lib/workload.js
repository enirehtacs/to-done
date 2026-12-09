import { SIZE_DAYS } from './data.js';
import { iso, today0, todayIso, shortD, toDate } from './dates.js';

export const WORK_DAYS = 5;

// Bands follow the "stay under ~80% utilisation" rule of thumb from queueing theory.
// Above 130% is "Send help" (shown as "Overloaded" in the Pro report).
export function levelFor(pct) {
  if (pct > 130) return { level: 'Send help', color: '#FF4FA3' };
  if (pct > 100) return { level: 'Swamped', color: '#FF6B6B' };
  if (pct > 80) return { level: 'Busy', color: '#FF9B50' };
  if (pct >= 60) return { level: 'Steady', color: '#6E8BFF' };
  return { level: 'Free', color: '#4FD18B' };
}

// Workload for one space in a given week (off = 0 this week, 1 next week).
export function weekStats(page, off = 0) {
  const tStr = todayIso();
  const t = today0();
  const mon = new Date(t.getFullYear(), t.getMonth(), t.getDate() - ((t.getDay() + 6) % 7) + 7 * off);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
    days.push({ d, v: iso(d), open: 0, done: 0, w: 0 });
  }
  const startV = days[0].v;
  const endV = days[6].v;
  const projs = [];
  let need = 0, dueN = 0, overN = 0, doneN = 0;

  (page ? page.projects : []).forEach((pr) => {
    const P = { name: pr.name, due: [], over: [], doneL: [], need: 0 };
    pr.tasks.forEach((tk) => {
      const w = SIZE_DAYS[tk.size || 'med'];
      if (tk.done) {
        if (tk.doneAt && tk.doneAt >= startV && tk.doneAt <= endV) P.doneL.push(tk);
      } else if (tk.due && off === 0 && tk.due < tStr) {
        P.over.push(tk); P.need += w;
      } else if (tk.due && tk.due >= startV && tk.due <= endV) {
        P.due.push(tk); P.need += w;
      }
      if (tk.due && tk.due >= startV && tk.due <= endV) {
        const dd = days.find((x) => x.v === tk.due);
        if (dd) { if (tk.done) dd.done++; else { dd.open++; dd.w += w; } }
      }
    });
    const byDue = (a, b) => (a.due < b.due ? -1 : 1);
    P.due.sort(byDue); P.over.sort(byDue);
    need += P.need; dueN += P.due.length; overN += P.over.length; doneN += P.doneL.length;
    projs.push(P);
  });

  const pct = Math.round((need / WORK_DAYS) * 100);
  const remaining = days.filter((dd) => dd.v >= tStr);
  let heavy = null;
  remaining.forEach((dd) => { if (dd.open && (!heavy || dd.w > heavy.w)) heavy = dd; });
  projs.sort((a, b) => b.need - a.need);
  return { space: page ? page.name : '', need, pct, ...levelFor(pct), projs, dueN, overN, doneN, days, heavy, mon, sun: days[6].d };
}

const r1 = (x) => Math.round(x * 10) / 10;
export const round1 = r1;

export function weekText(w, tone, off) {
  const range = shortD(iso(w.mon)) + ' – ' + shortD(iso(w.sun));
  const when = off ? 'next week' : 'this week';
  const dl = (tk) => toDate(tk.due).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const dStr = (x) => { x = r1(x); return x + (x === 1 ? ' day' : ' days'); };

  if (tone === 'pro') {
    const proLevel = w.level === 'Send help' ? 'Overloaded' : w.level;
    const L = [w.space + ': workload for ' + when + ' (' + range + ')', proLevel + ': ' + r1(w.need) + ' of 5 work days (' + w.pct + '%)'];
    w.projs.forEach((P) => {
      if (!P.due.length && !P.over.length && !P.doneL.length) return;
      L.push('');
      L.push(P.name + (P.need ? ' (~' + dStr(P.need) + ')' : ''));
      P.over.forEach((tk) => L.push('• ' + tk.text + ': overdue since ' + shortD(tk.due)));
      P.due.forEach((tk) => L.push('• ' + tk.text + ': ' + dl(tk)));
      P.doneL.forEach((tk) => L.push('• Done: ' + tk.text));
    });
    const cap = {
      Free: 'Plenty of room. Happy to take on more.',
      Steady: 'On track, with some room for small requests.',
      Busy: 'Near full. New requests may push dates back.',
      Swamped: 'Over capacity. New requests will need to wait, or dates will move.',
      'Send help': 'Well over capacity. Something has to give: a deadline, the scope, or an extra pair of hands.',
    }[w.level];
    L.push('');
    L.push('Capacity: ' + cap);
    return L.join('\n');
  }

  const vibe = { Free: 'pretty chill', Steady: 'manageable', Busy: 'a busy one', Swamped: 'absolutely cooked', 'Send help': 'a full-blown five-alarm fire. Send snacks, coffee and backup' }[w.level];
  let t = w.space + ' ' + when + ' is ' + vibe + ': ' + r1(w.need) + ' of 5 work days.';
  const big = w.projs.find((P) => P.need > 0);
  if (big) t += ' ' + big.name + ' is the big one.';
  if (w.overN) t += ' ' + w.overN + ' thing' + (w.overN === 1 ? ' is' : 's are') + ' already late (oops).';
  if (w.doneN) t += ' Already knocked out ' + w.doneN + '.';
  if (w.heavy) t += ' Worst day is ' + w.heavy.d.toLocaleDateString('en-GB', { weekday: 'long' }) + '.';
  return t;
}
