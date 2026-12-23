import { useRef, useState } from 'react';
import { useFlip } from '../lib/useFlip.js';
import { fmt, parseQuick, rel } from '../lib/dates.js';
import { BAR_COLOR, byUrgency } from '../lib/data.js';
import { round1, weekStats } from '../lib/workload.js';
import TaskRow from './TaskRow.jsx';
import { Calendar, Plus, Trash, Grip, ChevRight } from './Icons.jsx';

const Bars = ({ n }) => {
  const c = BAR_COLOR[n - 1];
  return (
    <span className="bars" aria-hidden="true">
      {[1, 2, 3, 4].map((i) => <span key={i} style={{ height: 2 + i * 3, background: i <= n ? c : '#2E2E35' }} />)}
    </span>
  );
};

export function Legend() {
  return (
    <div className="legend" data-tour="legend" aria-label="How to read this page">
      <div className="legend-group">
        <span className="legend-title">Time</span>
        <span className="legend-item"><Bars n={1} />&lt;1 hour</span>
        <span className="legend-item"><Bars n={2} />Few hours</span>
        <span className="legend-item"><Bars n={3} />1 day</span>
        <span className="legend-item"><Bars n={4} />2–3 days</span>
        <span className="legend-note">tap bars to change</span>
      </div>
      <div className="legend-group">
        <span className="legend-item">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#C6F432" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 4v16M3 8l4-4 4 4M14 6h7M14 12h5M14 18h3" /></svg>
          Most urgent on top
        </span>
        <span className="legend-item">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9B9BA4" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20" /></svg>
          Drag to another project
        </span>
      </div>
    </div>
  );
}

function EditableTitle({ value, onSave, className, label }) {
  const [editing, setEditing] = useState(false);
  const [v, setV] = useState(value);
  const save = () => { setEditing(false); const t = v.trim(); if (t && t !== value) onSave(t); else setV(value); };
  if (editing) {
    return <input className={className + ' title-edit'} aria-label={label} autoFocus value={v} onChange={(e) => setV(e.target.value)} onBlur={save}
      onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { setV(value); setEditing(false); } }} />;
  }
  return <button className={className + ' title-btn'} title="Click to rename" onClick={() => { setV(value); setEditing(true); }}>{value}</button>;
}

function ProjectCard({ page, project, act, drag, draft, setDraft, pdrag }) {
  const doneN = project.tasks.filter((t) => t.done).length;
  const pct = project.tasks.length ? Math.round((doneN / project.tasks.length) * 100) : 0;
  const ordered = [...project.tasks].sort(byUrgency);
  // Finished tasks: show the 3 most recent; the rest fold away behind a toggle (nothing is removed).
  const [showAllDone, setShowAllDone] = useState(false);
  const openTasks = ordered.filter((t) => !t.done);
  const doneTasks = ordered.filter((t) => t.done);
  const hiddenDone = showAllDone ? 0 : Math.max(0, doneTasks.length - 3);
  const visible = [...openTasks, ...doneTasks.slice(0, doneTasks.length - hiddenDone)];
  const listRef = useRef(null);
  useFlip(listRef);
  const quick = [['Today', rel(0)], ['Tomorrow', rel(1)], ['Next week', rel(7)]];
  const custom = draft.due && !quick.some((q) => q[1] === draft.due);

  const add = () => {
    if (!draft.text.trim()) return;
    const p = draft.due ? { text: draft.text.trim(), due: draft.due } : parseQuick(draft.text);
    act.addTask(page.id, project.id, p.text, p.due);
    setDraft({ text: '', due: '' });
  };

  return (
    <article
      className={'project' + (drag.active && drag.overProj === project.id ? ' is-over' : '')
        + (pdrag.id === project.id ? ' is-moving' : '') + (pdrag.id && pdrag.over === project.id && pdrag.id !== project.id ? ' is-proj-target' : '')}
      onDragOver={(e) => {
        if (pdrag.id) { e.preventDefault(); pdrag.setOver(project.id); return; }
        if (!drag.active) return; e.preventDefault(); drag.over(null, project.id);
      }}
      onDrop={(e) => {
        if (pdrag.id) { e.preventDefault(); pdrag.drop(project.id); return; }
        if (!drag.active) return; e.preventDefault(); drag.drop(project.id, null);
      }}
    >
      <div className="project-head">
        <span
          className="proj-grip"
          draggable
          onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'project:' + project.id); pdrag.start(project.id); }}
          onDragEnd={pdrag.end}
          title="Drag to reorder projects"
          aria-label={'Drag to reorder ' + project.name}
        ><Grip /></span>
        <EditableTitle className="project-title" label="Project name" value={project.name} onSave={(v) => act.renameProject(page.id, project.id, v)} />
        <span className="muted-sm">{doneN} / {project.tasks.length} done</span>
        <button className="icon-btn icon-btn-ghost" aria-label={'Delete project ' + project.name} onClick={() => act.deleteProject(page.id, project.id)}><Trash /></button>
      </div>
      <div className="progress"><div style={{ width: pct + '%', background: page.color }} /></div>

      <ul className="task-list" ref={listRef}>
        {visible.map((t) => <TaskRow key={t.id} page={page} project={project} task={t} act={act} drag={drag} />)}
      </ul>
      {doneTasks.length > 3 && (
        <button className="done-toggle" onClick={() => setShowAllDone(!showAllDone)} aria-expanded={showAllDone}>
          <span className={'done-chev' + (showAllDone ? ' is-open' : '')}><ChevRight size={12} /></span>
          {showAllDone ? 'Hide older finished tasks' : hiddenDone + ' more finished ' + (hiddenDone === 1 ? 'task' : 'tasks')}
        </button>
      )}
      {!project.tasks.length && <div className="empty-sm">Empty. Enjoy it while it lasts.</div>}

      <div className="add-row">
        <div className="add-line">
          <input aria-label={'New task in ' + project.name} placeholder="Add a task… (“tmr” works too)" value={draft.text}
            onChange={(e) => setDraft({ ...draft, text: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') add(); }} />
          <button className="btn-lime btn-square" onClick={add} aria-label={'Add task to ' + project.name}><Plus size={16} w={2.6} /></button>
        </div>
        <div className="add-dates">
          {quick.map(([label, v]) => (
            <button key={label} className={'date-pill' + (draft.due === v ? ' is-on' : '')} onClick={() => setDraft({ ...draft, due: draft.due === v ? '' : v })}>{label}</button>
          ))}
          <button className={'date-pill' + (custom ? ' is-on' : '')} onClick={() => act.openPicker({ mode: 'draft', projId: project.id, label: 'New task in ' + project.name, due: draft.due, onPick: (v) => setDraft((d) => ({ ...d, due: v })) })}>
            <Calendar /> {custom ? fmt(draft.due) : 'Pick date'}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function SpaceView({ page, act }) {
  const [drafts, setDrafts] = useState({});
  const [addingProj, setAddingProj] = useState(false);
  const [projName, setProjName] = useState('');
  const [dragState, setDragState] = useState({ dragId: null, fromProj: null, overId: null, overProj: null });
  const [projDrag, setProjDrag] = useState({ id: null, over: null });
  const pdrag = {
    id: projDrag.id,
    over: projDrag.over,
    start: (id) => setProjDrag({ id, over: null }),
    end: () => setProjDrag({ id: null, over: null }),
    setOver: (id) => { if (projDrag.over !== id) setProjDrag((s) => ({ ...s, over: id })); },
    drop: (targetId) => { if (projDrag.id && projDrag.id !== targetId) act.moveProject(page.id, projDrag.id, targetId); setProjDrag({ id: null, over: null }); },
  };

  const drag = {
    active: Boolean(dragState.dragId),
    dragId: dragState.dragId,
    overId: dragState.overId,
    overProj: dragState.overProj,
    start: (id, projId) => setDragState({ dragId: id, fromProj: projId, overId: null, overProj: null }),
    end: () => setDragState({ dragId: null, fromProj: null, overId: null, overProj: null }),
    over: (id, projId) => { if (dragState.overId !== id || dragState.overProj !== projId) setDragState((s) => ({ ...s, overId: id, overProj: projId })); },
    drop: (toProj, beforeId) => {
      if (dragState.dragId && dragState.dragId !== beforeId) act.moveTask(page.id, dragState.fromProj, dragState.dragId, toProj, beforeId);
      setDragState({ dragId: null, fromProj: null, overId: null, overProj: null });
    },
  };

  const all = page.projects.flatMap((pr) => pr.tasks);
  const open = all.filter((t) => !t.done).length;
  const overdue = all.filter((t) => !t.done && t.due && t.due < rel(0)).length;
  const done = all.filter((t) => t.done).length;
  const L = weekStats(page, 0);

  const addProject = () => {
    const v = projName.trim();
    if (v) act.addProject(page.id, v);
    setProjName('');
    setAddingProj(false);
  };

  return (
    <div className="space">
      <div className="space-head">
        <div>
          <div className="space-kicker"><span className="dot" style={{ background: page.color }} />Space
            <button className="link-btn link-danger" onClick={() => act.deletePage(page.id)}>Delete space</button>
          </div>
          <EditableTitle className="space-title" label="Space name" value={page.name} onSave={(v) => act.renamePage(page.id, v)} />
        </div>
        <div className="stats">
          <div className="stat"><b>{open}</b><span>open</span></div>
          <div className="stat"><b className="red">{overdue}</b><span>overdue</span></div>
          <div className="stat"><b className="lime">{done}</b><span>done</span></div>
        </div>
      </div>

      <button className="workload" data-tour="workload" onClick={() => act.openReport(page.id)}>
        <div className="workload-left">
          <div className="eyebrow-muted">Workload this week</div>
          <div className="workload-level" style={{ color: L.color }}>{L.level} <span>{L.pct}%</span></div>
        </div>
        <div className="workload-mid">
          <div className="workload-sub">{round1(L.need)} of 5 work days</div>
          <div className="meter"><div style={{ width: Math.min(100, Math.round(L.pct / 1.5)) + '%', background: L.color }} /><i /></div>
        </div>
        <span className="btn-lime btn-pill">Report &amp; copy</span>
      </button>
      <Legend />

      <div className="projects" data-tour="projects">
        {page.projects.map((pr) => (
          <ProjectCard key={pr.id} page={page} project={pr} act={act} drag={drag} pdrag={pdrag}
            draft={drafts[pr.id] || { text: '', due: '' }}
            setDraft={(d) => setDrafts((all) => ({ ...all, [pr.id]: typeof d === 'function' ? d(all[pr.id] || { text: '', due: '' }) : d }))} />
        ))}
        <article className="project project-new">
          {addingProj ? (
            <div className="add-line">
              <input autoFocus aria-label="New project name" placeholder="Project name" value={projName}
                onChange={(e) => setProjName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addProject(); if (e.key === 'Escape') setAddingProj(false); }} />
              <button className="btn-lime" onClick={addProject}>Create</button>
            </div>
          ) : (
            <button className="btn-ghost-plain" onClick={() => setAddingProj(true)}><Plus /> New project</button>
          )}
        </article>
      </div>
    </div>
  );
}
