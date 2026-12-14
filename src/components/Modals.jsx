import { useEffect, useMemo, useRef, useState } from 'react';
import { iso, rel, shortD, todayIso, toDate } from '../lib/dates.js';
import { round1, weekStats, weekText } from '../lib/workload.js';
import { countTasks } from '../lib/merge.js';
import { ChevLeft, ChevRight, Close, Trash } from './Icons.jsx';

function useEscape(onClose) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
}

/* ---------- Post-it note ---------- */
export function NoteModal({ page, project, task, act, onClose }) {
  useEscape(onClose);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="postit" role="dialog" aria-label="Task note" onClick={(e) => e.stopPropagation()}>
        <span className="tape" aria-hidden="true" />
        <button className="postit-close" onClick={onClose} aria-label="Close note"><Close /></button>
        <div className="postit-where">{page.name} · {project.name}</div>
        <div className="postit-title">{task.text}</div>
        <textarea aria-label="Note" placeholder="Scribble something…" autoFocus value={task.note || ''}
          onChange={(e) => act.updateTask(page.id, project.id, task.id, { note: e.target.value })} />
        <div className="postit-foot">
          <button className="postit-delete" onClick={() => act.askDeleteTask(page.id, project.id, task, onClose)}><Trash /> Delete task</button>
          <button className="postit-done" onClick={onClose}>Stick it</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Calendar ---------- */
export function DatePicker({ label, value, onPick, onClose }) {
  useEscape(onClose);
  const [ym, setYm] = useState(() => {
    const start = value ? toDate(value) : new Date();
    return { y: start.getFullYear(), m: start.getMonth() };
  });
  const tStr = todayIso();
  const first = new Date(ym.y, ym.m, 1);
  const gridStart = new Date(ym.y, ym.m, 1 - first.getDay()); // weeks start on Sunday
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    if (i >= 35 && d.getMonth() !== ym.m) break;
    cells.push(d);
  }
  const shift = (n) => { const d = new Date(ym.y, ym.m + n, 1); setYm({ y: d.getFullYear(), m: d.getMonth() }); };
  const pick = (v) => { onPick(v); onClose(); };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="calendar" role="dialog" aria-label="Pick a due date" onClick={(e) => e.stopPropagation()}>
        <div className="cal-for">{label}</div>
        <div className="cal-head">
          <button className="cal-nav" onClick={() => shift(-1)} aria-label="Previous month"><ChevLeft size={14} /></button>
          <div className="cal-title">{first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</div>
          <button className="cal-nav" onClick={() => shift(1)} aria-label="Next month"><ChevRight size={14} /></button>
        </div>
        <div className="cal-grid cal-wd">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
        <div className="cal-grid">
          {cells.map((d) => {
            const v = iso(d);
            const cls = ['cal-day', d.getMonth() !== ym.m && 'is-out', v < tStr && 'is-past', v === tStr && 'is-today', v === value && 'is-sel'].filter(Boolean).join(' ');
            return <button key={v} className={cls} onClick={() => pick(v)} aria-label={d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}>{d.getDate()}</button>;
          })}
        </div>
        <div className="cal-quick">
          <button onClick={() => pick(rel(0))}>Today</button>
          <button onClick={() => pick(rel(1))}>Tomorrow</button>
          <button onClick={() => pick(rel(7))}>Next week</button>
          <button className="cal-clear" onClick={() => pick('')}>No date</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Weekly workload report ---------- */
export function ReportModal({ page, tone, setTone, onClose }) {
  useEscape(onClose);
  const [off, setOff] = useState(0);
  const [copied, setCopied] = useState(false);
  const ref = useRef(null);
  const w = useMemo(() => weekStats(page, off), [page, off]);
  const text = weekText(w, tone, off);
  const maxW = Math.max(1, ...w.days.map((d) => d.w));
  const tStr = todayIso();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      try { ref.current.focus(); ref.current.select(); document.execCommand('copy'); setCopied(true); } catch { /* user can copy manually */ }
    }
  };

  const seg = (opts, cur, set) => (
    <div className="seg">
      {opts.map(([label, v]) => <button key={label} className={cur === v ? 'is-on' : ''} onClick={() => { set(v); setCopied(false); }}>{label}</button>)}
    </div>
  );

  return (
    <div className="overlay overlay-top" onClick={onClose}>
      <div className="report" role="dialog" aria-label="Workload report" onClick={(e) => e.stopPropagation()}>
        <div className="report-head">
          <div>
            <div className="eyebrow-muted">{w.space} · {shortD(iso(w.mon))} – {shortD(iso(w.sun))}</div>
            <div className="report-level" style={{ color: w.color }}>{w.level} · {w.pct}%</div>
            <div className="report-sub">{round1(w.need)} of 5 work days · {w.dueN} due{w.overN ? ' · ' + w.overN + ' overdue' : ''}{w.doneN ? ' · ' + w.doneN + ' done' : ''}</div>
          </div>
          <div className="report-controls">
            {seg([['This week', 0], ['Next week', 1]], off, setOff)}
            <button className="icon-btn" onClick={onClose} aria-label="Close"><Close size={14} /></button>
          </div>
        </div>

        <div className="meter meter-lg"><div style={{ width: Math.min(100, Math.round(w.pct / 1.5)) + '%', background: w.color }} /><i /></div>

        <div className="days">
          {w.days.map((d) => {
            const past = d.v < tStr;
            return (
              <div key={d.v} className="day">
                <div className="day-n">{d.w ? round1(d.w) + 'd' : d.done ? '✓' : ''}</div>
                <div className="day-bar"><div style={{ height: Math.round((d.w / maxW) * 72), background: past || !d.open ? '#3A3A44' : w.color }} /></div>
                <div className={'day-l' + (d.v === tStr ? ' is-today' : '')}>{d.d.toLocaleDateString('en-GB', { weekday: 'short' })}</div>
              </div>
            );
          })}
        </div>

        <div className="report-tone">
          <span className="muted-sm">Tone</span>
          {seg([['Pro', 'pro'], ['Casual', 'casual']], tone, setTone)}
        </div>

        <textarea ref={ref} readOnly aria-label="Report to copy" value={text} className="report-text" />
        <button className="btn-lime btn-big" onClick={copy}>{copied ? 'Copied! Paste it anywhere' : 'Copy report'}</button>
      </div>
    </div>
  );
}

/* ---------- Confirm ---------- */
export function ConfirmDialog({ title, body, yes, onYes, onClose }) {
  useEscape(onClose);
  const single = yes === 'OK';
  return (
    <div className="overlay" onClick={onClose}>
      <div className="confirm" role="alertdialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {body && <p>{body}</p>}
        <div className="confirm-actions">
          {!single && <button className="btn-ghost" onClick={onClose}>Cancel</button>}
          <button className={single ? 'btn-lime' : 'btn-danger'} autoFocus onClick={() => { onYes(); onClose(); }}>{yes}</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Earlier versions (kept in the account, one per day) ---------- */
export function HistoryModal({ history, onRestore, onClose }) {
  useEscape(onClose);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="confirm history" role="dialog" aria-label="Earlier versions" onClick={(e) => e.stopPropagation()}>
        <h2>Earlier versions</h2>
        <p>Your account keeps the last version from each of the past 7 days you used the app.</p>
        <ul className="history-list">
          {history.map((h) => (
            <li key={h.at}>
              <div>
                <b>{new Date(h.at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}</b>
                <span>{new Date(h.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} · {countTasks(h.data)} tasks · {(h.data && h.data.pages ? h.data.pages.length : 0)} spaces</span>
              </div>
              <button className="btn-ghost" onClick={() => onRestore(h)}>Restore</button>
            </li>
          ))}
        </ul>
        <div className="confirm-actions"><button className="btn-lime" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}
