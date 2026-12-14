import { useRef, useState } from 'react';
import { ChevLeft, ChevRight, Gear, Plus, Sun } from './Icons.jsx';
import ColorPicker from './ColorPicker.jsx';

export default function Sidebar({ data, view, setView, open, setOpen, todayCount, act, cloud, desktop }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [menu, setMenu] = useState(false);
  const fileRef = useRef(null);

  const openCount = (p) => p.projects.reduce((a, pr) => a + pr.tasks.filter((t) => !t.done).length, 0);

  const submit = () => {
    const v = name.trim();
    if (v) act.addPage(v);
    setName('');
    setAdding(false);
  };

  if (!open) {
    return (
      <nav className="rail" aria-label="Spaces">
        <button className="icon-btn icon-btn-lg" data-tour="collapse" onClick={() => setOpen(true)} aria-label="Open sidebar"><ChevRight /></button>
        <button className={'rail-btn' + (view === 'today' ? ' is-active' : '')} data-tour="today" onClick={() => setView('today')} aria-label="Today"><Sun /></button>
        {data.pages.map((p) => (
          <button key={p.id} className={'rail-btn' + (view === p.id ? ' is-active' : '')} style={{ color: p.color }} onClick={() => setView(p.id)} aria-label={p.name}>
            {p.name.charAt(0).toUpperCase()}
          </button>
        ))}
      </nav>
    );
  }

  return (
    <nav className="sidebar" aria-label="Spaces">
      <div className="sidebar-top">
        <div className="logo"><span className="logo-to">to</span> done<span className="logo-dot">.</span></div>
        <button className="icon-btn" data-tour="collapse" onClick={() => setOpen(false)} aria-label="Close sidebar"><ChevLeft /></button>
      </div>

      <button className={'nav-item nav-today' + (view === 'today' ? ' is-active' : '')} data-tour="today" onClick={() => setView('today')}>
        <Sun /><span className="grow">Today</span><span className="badge">{todayCount}</span>
      </button>

      <div className="nav-label">Spaces</div>
      {data.pages.map((p) => (
        <div key={p.id} className={'nav-row' + (view === p.id ? ' is-active' : '')}>
          <ColorPicker color={p.color} name={p.name} onPick={(c) => act.recolorPage(p.id, c)} />
          <button className="nav-item nav-space" onClick={() => setView(p.id)}>
            <span className="grow ellipsis">{p.name}</span>
            <span className="nav-count">{openCount(p)}</span>
          </button>
        </div>
      ))}

      {adding ? (
        <div className="inline-add">
          <input autoFocus aria-label="New space name" placeholder="e.g. Side hustle" value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') setAdding(false); }} />
          <button className="btn-lime" onClick={submit}>Add</button>
        </div>
      ) : (
        <button className="nav-item nav-new" data-tour="newspace" onClick={() => setAdding(true)}><Plus /> New space</button>
      )}

      <div className="sidebar-foot">
        {cloud.acct !== 'off' && (
          <div className={'sync-line sync-' + cloud.acct}>
            <span className="sync-dot" />
            {{
              connecting: 'Connecting to your Claude account…',
              slow: 'Can’t reach your account yet. Saving on this device.',
              synced: 'Saved to your Claude account',
              saving: 'Saving…',
              error: 'Sync paused. Saving on this device.',
            }[cloud.acct]}
          </div>
        )}
        {cloud.enabled && cloud.user && (
          <>
            <div className={'sync-line sync-' + (cloud.state === 'saved' ? 'synced' : cloud.state)}>
              <span className="sync-dot" />
              {{ saved: 'Saved to your account', saving: 'Saving…', error: 'Not saved to your account yet. Retrying. Keep this tab open.' }[cloud.state]}
            </div>
            <div className="sync-line">
              <span className="ellipsis">{cloud.user.email}</span>
              <button className="link-btn" onClick={cloud.signOut}>Sign out</button>
            </div>
          </>
        )}
        {desktop.state === 'available' && (
          <button className="btn-ghost w-full desk-btn" onClick={desktop.install}>Install as desktop app</button>
        )}
        {desktop.state === 'installed' && desktop.canOpen && (
          <button className="btn-ghost w-full desk-btn" onClick={desktop.open}>Open desktop app</button>
        )}
        <button className="nav-item nav-settings" data-tour="settings" onClick={() => setMenu(!menu)} aria-expanded={menu}><Gear /> Backup &amp; settings</button>
        {menu && (
          <div className="settings">
            <button onClick={act.exportBackup}>Download backup</button>
            <button onClick={() => fileRef.current && fileRef.current.click()}>Restore from backup</button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => { const f = e.target.files[0]; if (f) act.importBackup(f); e.target.value = ''; }} />
            <button onClick={() => { setMenu(false); act.changeVibe(); }}>Change quote vibe</button>
            <button onClick={() => { setMenu(false); act.startTour(); }}>Show the tour again</button>
            {cloud.hasHistory && <button onClick={() => { setMenu(false); cloud.openHistory(); }}>Earlier versions (last 7 days)</button>}
            {cloud.safety && <button onClick={() => { setMenu(false); cloud.restoreSafety(); }}>Bring back other copy ({new Date(cloud.safety.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })})</button>}
            <button onClick={act.loadSample}>Load sample tasks</button>
            <button className="danger" onClick={act.startFresh}>Clear all tasks (keep spaces &amp; projects)</button>
            <div className="build-stamp">Version: updated {new Date(__BUILD_TIME__).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
          </div>
        )}
      </div>
    </nav>
  );
}
