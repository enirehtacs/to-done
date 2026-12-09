import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Note } from './Icons.jsx';

/* ---------- little mock-ups shown inside the tour ---------- */
const Badge = ({ n }) => <span className="tour-badge">{n}</span>;

function TaskAnatomy() {
  return (
    <div className="tour-demo">
      <div className="tour-demo-row">
        <span className="tour-col"><Badge n="1" /><span className="check-box"><Check /></span></span>
        <span className="tour-col tour-col-grow"><Badge n="2" /><span className="tour-demo-text">Send material board</span></span>
        <span className="tour-col"><Badge n="3" /><span className="bars"><span style={{ height: 6, background: '#FFC24B' }} /><span style={{ height: 10, background: '#FFC24B' }} /><span style={{ height: 14, background: '#2E2E35' }} /></span></span>
        <span className="tour-col"><Badge n="4" /><span className="tour-demo-note"><Note filled /></span></span>
        <span className="tour-col"><Badge n="5" /><span className="chip chip-today">Today</span></span>
      </div>
      <ol className="tour-demo-key">
        <li><b>Tick</b> when done. It stays, greyed and crossed out.</li>
        <li><b>Tap the name</b> to rename it.</li>
        <li><b>Bars</b> = how long it takes. Tap to change.</li>
        <li><b>Note</b> opens a post-it for details.</li>
        <li><b>Date</b> opens the calendar.</li>
      </ol>
    </div>
  );
}

function WorkloadDemo() {
  return (
    <div className="tour-demo">
      <div className="tour-demo-load">
        <div><span className="tour-demo-level">Busy</span> <span className="muted-sm">84%</span></div>
        <div className="muted-sm">4.2 of 5 work days</div>
      </div>
      <div className="meter"><div style={{ width: '70%', background: '#FF9B50' }} /><i /></div>
      <div className="tour-demo-scale"><span>Free</span><span>Steady</span><span>Busy</span><span>Swamped</span></div>
    </div>
  );
}

export const TOUR_STEPS = [
  { title: 'Welcome to to done.', body: 'A 30-second tour of how it works. Tap Next, or Skip anytime.' },
  { target: ['quote'], title: 'Your quote of the day', body: 'A new one every day, picked just for you. Tap the shuffle if today’s doesn’t hit.' },
  { target: ['welcome', 'quickadd', 'newspace'], title: 'Start with a space', body: 'A space is one part of your life: a job, a side hustle, travel plans. Make one, then add projects and tasks inside it.' },
  { target: ['today'], title: 'Today', body: 'Everything overdue, due today and due this week, pulled from all your spaces into one list. Most urgent first.' },
  { title: 'Anatomy of a task', demo: TaskAnatomy },
  { title: 'How busy is your week?', body: 'Each space adds up its tasks’ time against a 5-day work week. Tap the bar to copy a report for whoever’s asking.', demo: WorkloadDemo },
  { target: ['collapse'], title: 'Need more room?', body: 'Hide or show the sidebar with this arrow.' },
  { target: ['settings'], title: 'Backup & settings', body: 'Download a backup, restore one, or replay this tour anytime.' },
  { title: 'You’re all set', body: 'Go make your first space. Future you says thanks.', last: true },
];

/* ---------- the tour ---------- */
const GAP = 46; // room for the arrow between the card and what it points at

function findTarget(names) {
  if (!names) return null;
  for (const n of names) {
    const els = document.querySelectorAll('[data-tour="' + n + '"]');
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
  }
  return null;
}

export default function Tour({ onClose }) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState(null); // target rect
  const [pos, setPos] = useState(null); // tooltip placement
  const card = useRef(null);
  const step = TOUR_STEPS[i];
  const total = TOUR_STEPS.length;

  const measure = useCallback(() => {
    const el = findTarget(step.target);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cw = Math.min(360, vw - 24);
    const ch = card.current ? card.current.offsetHeight : 220;
    if (!el) { setBox(null); setPos({ left: (vw - cw) / 2, top: Math.max(16, (vh - ch) / 2), w: cw, side: null }); return; }
    const r = el.getBoundingClientRect();
    const b = { left: r.left - 6, top: r.top - 6, width: r.width + 12, height: r.height + 12 };
    setBox(b);
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let side;
    if (r.right + GAP + cw + 12 < vw && r.width < vw * 0.4) side = 'right';
    else if (r.bottom + GAP + ch + 12 < vh) side = 'below';
    else if (r.top - GAP - ch - 12 > 0) side = 'above';
    else side = 'overlay';
    let left; let top;
    if (side === 'right') { left = b.left + b.width + GAP; top = Math.min(Math.max(12, cy - ch / 2), vh - ch - 12); }
    else if (side === 'below') { left = Math.min(Math.max(12, cx - cw / 2), vw - cw - 12); top = b.top + b.height + GAP; }
    else if (side === 'above') { left = Math.min(Math.max(12, cx - cw / 2), vw - cw - 12); top = b.top - GAP - ch; }
    else { left = (vw - cw) / 2; top = Math.max(12, vh - ch - 16); }
    // where the arrow sits along the card's edge, pointing at the target's centre
    const arrow = side === 'right' ? Math.min(Math.max(18, cy - top), ch - 18) : Math.min(Math.max(22, cx - left), cw - 22);
    setPos({ left, top, w: cw, side, arrow });
  }, [step]);

  // Bring the target into view, then place the card.
  useEffect(() => {
    const el = findTarget(step.target);
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const t = setTimeout(measure, el ? 320 : 0);
    return () => clearTimeout(t);
  }, [step, measure]);
  useLayoutEffect(() => { measure(); }, [measure]);
  useEffect(() => {
    const on = () => measure();
    window.addEventListener('resize', on);
    window.addEventListener('scroll', on, true);
    return () => { window.removeEventListener('resize', on); window.removeEventListener('scroll', on, true); };
  }, [measure]);

  const next = useCallback(() => (i < total - 1 ? setI(i + 1) : onClose()), [i, total, onClose]);
  const back = useCallback(() => setI(Math.max(0, i - 1)), [i]);
  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); next(); }
      if (e.key === 'ArrowLeft') back();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [next, back, onClose]);

  const Demo = step.demo;
  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={'Tour, step ' + (i + 1) + ' of ' + total}>
      {box ? (
        <div className="tour-spot" style={{ left: box.left, top: box.top, width: box.width, height: box.height }} />
      ) : (
        <div className="tour-dim" />
      )}
      <div
        ref={card}
        className={'tour-card' + (pos && pos.side ? ' side-' + pos.side : '')}
        style={pos ? { left: pos.left, top: pos.top, width: pos.w, '--arrow': pos.arrow + 'px' } : { visibility: 'hidden' }}
      >
        {pos && pos.side && pos.side !== 'overlay' && (
          <svg className="tour-arrow" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
            <path d="M17 31 V6 M7 15 L17 4 L27 15" fill="none" stroke="#C6F432" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        <div className="tour-step">{i + 1} / {total}</div>
        <h2>{step.title}</h2>
        {step.body && <p>{step.body}</p>}
        {Demo && <Demo />}
        <div className="tour-foot">
          <div className="tour-dots" aria-hidden="true">
            {TOUR_STEPS.map((_, k) => <span key={k} className={k === i ? 'is-on' : ''} />)}
          </div>
          {!step.last && <button className="tour-skip" onClick={onClose}>Skip</button>}
          {i > 0 && <button className="btn-ghost tour-back" onClick={back}>Back</button>}
          <button className="btn-lime" onClick={next} autoFocus>{step.last ? 'Let’s go' : 'Next'}</button>
        </div>
      </div>
    </div>
  );
}
