import { useLayoutEffect, useRef, useState } from 'react';
import { dueChip } from '../lib/dates.js';
import { SIZE_BARS, SIZE_COLOR, SIZE_NAME, SIZE_NEXT } from '../lib/data.js';
import { Check, Grip, Note, Trash } from './Icons.jsx';

// One task line. Used in the Today list (showWhere) and inside project cards (draggable).
export default function TaskRow({ page, project, task, act, showWhere, drag }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.text);
  const box = useRef(null);
  // The edit box wraps and grows with the text, so the whole name stays visible.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 2 + 'px'; // + the 1px border top and bottom
  }, [draft, editing]);
  const chip = dueChip(task);
  const size = task.size || 'med';
  const bars = SIZE_BARS[size];
  const barColor = task.done ? '#5E5E68' : SIZE_COLOR[size];
  const hasNote = Boolean(task.note && task.note.trim());
  const ids = [page.id, project.id, task.id];

  const save = () => {
    const v = draft.trim();
    setEditing(false);
    if (v && v !== task.text) act.updateTask(...ids, { text: v });
    else setDraft(task.text);
  };

  const dragProps = drag && !editing ? {
    draggable: true,
    onDragStart: (e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', task.id); drag.start(task.id, project.id); },
    onDragEnd: drag.end,
    onDragOver: (e) => { if (!drag.active) return; e.preventDefault(); e.stopPropagation(); drag.over(task.id, project.id); },
    onDrop: (e) => { if (!drag.active) return; e.preventDefault(); e.stopPropagation(); drag.drop(project.id, task.id); },
  } : {};

  const dropping = drag && drag.overId === task.id && drag.active && drag.dragId !== task.id;

  return (
    <li
      data-flip={task.id}
      className={'task' + (editing ? ' is-editing' : '') + (task.done ? ' is-done' : '') + (drag ? ' is-draggable' : '') + (drag && drag.dragId === task.id ? ' is-dragging' : '') + (dropping ? ' is-drop-target' : '')}
      {...dragProps}
    >
      {drag && <span className="grip" aria-hidden="true"><Grip /></span>}
      <button className="check" onClick={() => act.toggleTask(...ids)} aria-label={(task.done ? 'Mark not done: ' : 'Mark done: ') + task.text}>
        <span className="check-box">{task.done && <Check />}</span>
      </button>

      <div className="task-main">
        {editing ? (
          <textarea
            ref={box}
            className="task-edit"
            aria-label="Task name"
            rows={1}
            autoFocus
            onFocus={(e) => { const n = e.target.value.length; e.target.setSelectionRange(n, n); }}
            value={draft}
            onChange={(e) => setDraft(e.target.value.replace(/\n/g, ' '))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); save(); }
              if (e.key === 'Escape') { setDraft(task.text); setEditing(false); }
            }}
            onBlur={save}
          />
        ) : (
          <button className="task-text" title="Click to rename" onClick={() => { setDraft(task.text); setEditing(true); }}>{task.text}</button>
        )}
        <div className="task-meta">
          <button className={'chip chip-' + chip.tone} onClick={() => act.openPicker({ mode: 'task', pageId: page.id, projId: project.id, taskId: task.id, label: task.text, due: task.due })} aria-label={'Change due date: ' + task.text + ' (' + chip.label + ')'}>
            {chip.label}
          </button>
          <button
            className="size-btn"
            onClick={() => act.updateTask(...ids, { size: SIZE_NEXT[size] })}
            aria-label={'Time needed: ' + SIZE_NAME[size] + '. Change for ' + task.text}
            title={SIZE_NAME[size] + ' · click to change'}
          >
            {[1, 2, 3, 4].map((i) => (
              <span key={i} style={{ height: 3 + i * 2, background: i <= bars ? barColor : '#2E2E35' }} />
            ))}
          </button>
          <button
            className={'note-btn' + (hasNote ? ' has-note' : '')}
            onClick={() => act.openNote(...ids)}
            aria-label={(hasNote ? 'Open note: ' : 'Add note: ') + task.text}
            title={hasNote ? 'Open note' : 'Add a note'}
          >
            <Note filled={hasNote} />
          </button>
          {showWhere && (
            <span className="task-where"><span className="dot-sm" style={{ background: page.color }} />{page.name} · {project.name}</span>
          )}
        </div>
      </div>

      <button className="del-btn" onClick={() => act.askDeleteTask(page.id, project.id, task)} aria-label={'Delete task: ' + task.text} title="Delete task">
        <Trash size={14} />
      </button>
    </li>
  );
}
