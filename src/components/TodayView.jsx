import { useMemo, useRef, useState } from 'react';
import { useFlip } from '../lib/useFlip.js';
import { byUrgency, quoteFor } from '../lib/data.js';
import { DAY, diffDays, dueText, parseQuick, today0, todayIso } from '../lib/dates.js';
import TaskRow from './TaskRow.jsx';
import AddToHome from './AddToHome.jsx';
import { Shuffle } from './Icons.jsx';

function FlipList({ children }) {
  const ref = useRef(null);
  useFlip(ref);
  return <ul className="list-card" ref={ref}>{children}</ul>;
}

function Welcome({ act }) {
  const [name, setName] = useState('');
  const make = (v) => { const t = (v || '').trim(); if (t) act.addPage(t); };
  return (
    <div className="welcome" data-tour="welcome">
      <h2>Let’s set you up</h2>
      <p>Make a <b>space</b> for each part of your life, like a job, a side hustle or just “Life”. Then add projects and tasks inside it.</p>
      <div className="add-line">
        <input autoFocus aria-label="Name your first space" placeholder="Name your first space" value={name}
          onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') make(name); }} />
        <button className="btn-lime" onClick={() => make(name)}>Create</button>
      </div>
      <div className="welcome-ideas">
        <span>Ideas:</span>
        {['Work', 'Side hustle', 'Study', 'Personal', 'Travel plans'].map((s) => (
          <button key={s} className="date-pill" onClick={() => make(s)}>{s}</button>
        ))}
      </div>
    </div>
  );
}

export default function TodayView({ data, act, seed, vibes }) {
  const [shift, setShift] = useState(0);
  const [text, setText] = useState('');
  const [target, setTarget] = useState('');

  const all = useMemo(() => {
    const list = [];
    data.pages.forEach((p) => p.projects.forEach((pr) => pr.tasks.forEach((t) => list.push({ p, pr, t }))));
    return list;
  }, [data]);

  const tStr = todayIso();
  const overdue = all.filter((x) => !x.t.done && x.t.due && diffDays(x.t.due) < 0);
  const due = all.filter((x) => !x.t.done && x.t.due && diffDays(x.t.due) === 0);
  const soon = all.filter((x) => { const n = diffDays(x.t.due); return !x.t.done && x.t.due && n > 0 && n <= 7; });
  const doneToday = all.filter((x) => x.t.done && x.t.doneAt === tStr);
  const byDue = (a, b) => byUrgency(a.t, b.t);

  const groups = [
    { key: 'over', title: 'Overdue', cls: 'g-over', list: [...overdue].sort(byDue) },
    { key: 'today', title: 'Today', cls: 'g-today', list: [...due].sort(byDue) },
    { key: 'soon', title: 'Next 7 days', cls: 'g-soon', list: [...soon].sort(byDue) },
    { key: 'done', title: 'Done today', cls: 'g-done', list: doneToday },
  ].filter((g) => g.list.length);

  const dayN = Math.floor(today0().getTime() / DAY);
  const quote = quoteFor(seed, dayN, shift, vibes);

  const targets = [];
  data.pages.forEach((p) => p.projects.forEach((pr) => targets.push({ value: p.id + '|' + pr.id, label: p.name + ' · ' + pr.name })));
  const tgt = targets.find((o) => o.value === target) ? target : (targets[0] && targets[0].value) || '';
  const parsed = parseQuick(text);

  const add = () => {
    if (!text.trim() || !tgt) return;
    const [pageId, projId] = tgt.split('|');
    act.addTask(pageId, projId, parsed.text, parsed.due);
    setText('');
  };

  return (
    <div className="today">
      {data.sample && (
        <div className="sample-banner">
          These are sample tasks so you can see how it works.
          <button className="btn-lime btn-sm" onClick={act.startFresh}>Clear tasks, keep my spaces</button>
        </div>
      )}

      <AddToHome />

      <div className="eyebrow">{today0().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <figure className="quote" data-tour="quote">
        <blockquote>{quote.text}</blockquote>
        <figcaption>
          <span>— {quote.by}</span>
          <button className="icon-btn icon-btn-round" onClick={() => setShift(shift + 1)} aria-label="Show another quote"><Shuffle /></button>
        </figcaption>
      </figure>

      {!data.pages.length && <Welcome act={act} />}

      {data.pages.length > 0 && <>
      <div className="pills">
        <span className="pill pill-over">{overdue.length} overdue</span>
        <span className="pill pill-today">{due.length} due today</span>
        <span className="pill pill-soon">{soon.length} this week</span>
      </div>

      <div className="quick-add" data-tour="quickadd">
        <input aria-label="Quick add a task" placeholder="Add anything… try “Call contractor fri”" value={text}
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add(); }} />
        {parsed.due && <span className="pill pill-today pill-sm">→ {dueText(parsed.due)}</span>}
        <select aria-label="Add to project" value={tgt} onChange={(e) => setTarget(e.target.value)}>
          {targets.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <button className="btn-lime" onClick={add}>Add</button>
      </div>
      <div className="hint">End with a date and it gets set for you: today, tmr, fri, next week, in 3 days, 25 dec.</div>

      {groups.map((g) => (
        <section key={g.key} className={'group ' + g.cls}>
          <div className="group-head"><span className="group-dot" /><h2>{g.title}</h2><span className="group-count">{g.list.length}</span></div>
          <FlipList>
            {g.list.map((x) => <TaskRow key={x.t.id} page={x.p} project={x.pr} task={x.t} act={act} showWhere />)}
          </FlipList>
        </section>
      ))}

      </>}

      {data.pages.length > 0 && !groups.length && <div className="empty-big">Nothing due this week. Suspiciously calm. Go jump off something (safely).</div>}
    </div>
  );
}
