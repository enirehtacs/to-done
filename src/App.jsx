import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import TodayView from './components/TodayView.jsx';
import SpaceView from './components/SpaceView.jsx';
import { ConfirmDialog, DatePicker, NoteModal, ReportModal } from './components/Modals.jsx';
import { COLORS, emptyData, newTask, personalSeed, sampleData, stripTasks, uid } from './lib/data.js';
import { diffDays, todayIso } from './lib/dates.js';
import { exportBackup, getStamp, loadData, loadSafety, loadUi, readBackup, saveData, saveSafety, saveUi, setStamp } from './lib/storage.js';
import { cloudEnabled, pullData, pushData, signOut, watchUser } from './lib/cloud.js';
import LoginScreen from './components/LoginScreen.jsx';
import Tour from './components/Tour.jsx';
import VibePicker from './components/VibePicker.jsx';
import { connectClaude, dataToDocs, docsToData, stable } from './lib/claudeSync.js';
import { drawIcon, getDesktop } from './lib/desktop.js';

export default function App() {
  // With email login on, nothing loads until we know who is signed in.
  const [data, setData] = useState(() => (cloudEnabled ? emptyData() : loadData()));
  const [auth, setAuth] = useState(cloudEnabled ? 'loading' : 'none'); // none | loading | out | in
  const uiInit = useMemo(() => loadUi(), []);
  const [view, setView] = useState(() => uiInit.view || 'today'); // reopen on the page you were last on
  const [navOpen, setNavOpen] = useState(() => (typeof uiInit.navOpen === 'boolean' ? uiInit.navOpen : window.innerWidth > 700));
  const [tone, setTone] = useState(uiInit.tone || 'pro');
  const [noteFor, setNoteFor] = useState(null);
  const [picker, setPicker] = useState(null);
  const [reportFor, setReportFor] = useState(null);
  const [user, setUser] = useState(null);
  const [confirm, setConfirm] = useState(null); // { title, body, yes, onYes }
  const [desk, setDesk] = useState({ state: 'unavailable', api: null });
  const [tour, setTour] = useState(false);
  const [vibe, setVibe] = useState(null); // null | 'first' | 'edit'
  const tourChecked = useRef(null);

  // Desktop app: give the installed app its icon; elsewhere, offer to install it.
  useEffect(() => {
    let alive = true;
    getDesktop().then(async (d) => {
      if (!d || !alive) return;
      if (d.window && d.app) { d.app.dock.setIcon(drawIcon()).catch(() => {}); setDesk({ state: 'inside', api: d }); return; }
      if (!d.install) return;
      const state = await d.install.state().catch(() => 'unavailable');
      if (alive) setDesk({ state, api: d });
    });
    return () => { alive = false; };
  }, []);
  const syncReady = useRef(false);
  const fromRemote = useRef(false); // the next data change came from the account, not from a click here
  const pending = useRef(null); // a change not yet uploaded: { uid, data, at }
  const [cloudState, setCloudState] = useState('saved'); // saving | saved | error
  const flushCloud = useCallback(() => {
    const p = pending.current;
    if (!p || !syncReady.current) return;
    pending.current = null;
    pushData(p.uid, p.data, p.at)
      .then(() => { setStamp(p.uid, 'pushedAt', p.at); if (!pending.current) setCloudState('saved'); })
      .catch(() => { if (!pending.current) pending.current = p; setCloudState('error'); });
  }, []);

  // ---------- sync to the Claude account (when opened on claude.ai) ----------
  const [acct, setAcct] = useState('off'); // off | connecting | slow | synced | saving | error
  const conn = useRef(null);
  const remoteReady = useRef(false);
  const applyingRemote = useRef(false);
  const dirty = useRef(false);
  const lastWritten = useRef({});
  const chain = useRef(Promise.resolve());
  const dataRef = useRef(data);
  useEffect(() => { dataRef.current = data; }, [data]);

  const queueSync = useCallback((d) => {
    const c = conn.current;
    if (!c) return;
    dirty.current = true;
    chain.current = chain.current.then(async () => {
      setAcct('saving');
      const want = dataToDocs(d);
      for (const k of Object.keys(want)) {
        const str = stable(want[k]);
        if (lastWritten.current[k] !== str) { await c.col.doc(k).set(want[k]); lastWritten.current[k] = str; }
      }
      for (const k of Object.keys(lastWritten.current)) {
        if (!(k in want)) { await c.col.doc(k).delete(); delete lastWritten.current[k]; }
      }
      dirty.current = false;
      setAcct('synced');
    }).catch(() => { dirty.current = false; setAcct('error'); });
  }, []);

  useEffect(() => {
    let alive = true;
    let unsub = () => {};
    let timer = null;
    connectClaude().then((c) => {
      if (!c || !alive) return;
      conn.current = c;
      setAcct('connecting');
      timer = setTimeout(() => setAcct((s) => (s === 'connecting' ? 'slow' : s)), 10000);
      unsub = c.col.onSnapshot((snap) => {
        if (snap.metadata.fromCache && !remoteReady.current) return; // wait for the confirmed copy
        clearTimeout(timer);
        if (snap.metadata.hasPendingWrites || dirty.current) return; // our own save in flight
        const stored = {};
        snap.docs.forEach((d) => { if (d.exists) stored[d.id] = stable(d.data()); });
        if (!remoteReady.current) {
          remoteReady.current = true;
          if (snap.empty) {
            // First time on this account: keep this device's tasks and upload them (samples wait for a first edit).
            lastWritten.current = {};
            if (!dataRef.current.sample) queueSync(dataRef.current);
            else setAcct('synced');
            return;
          }
        }
        lastWritten.current = stored;
        const remote = docsToData(snap.docs);
        if (remote.sample) {
          // Old sample tasks saved to the account: clear them, keep the spaces, and save that back.
          setData(stripTasks(remote));
          setAcct('synced');
          return;
        }
        if (stable(remote.pages) !== stable(dataRef.current.pages) || remote.sample !== Boolean(dataRef.current.sample)) {
          applyingRemote.current = true;
          setData(remote);
        }
        setAcct('synced');
      }, () => setAcct('error'));
    });
    return () => { alive = false; clearTimeout(timer); unsub(); };
  }, [queueSync]);

  // Save locally on every change; push to the account / cloud shortly after.
  useEffect(() => {
    if (cloudEnabled) { if (user) saveData(data, user.uid); }
    else saveData(data);
    if (applyingRemote.current) { applyingRemote.current = false; }
    else if (conn.current && remoteReady.current) {
      const t = setTimeout(() => queueSync(data), 600);
      return () => clearTimeout(t);
    }
    if (!cloudEnabled || !user) return;
    if (fromRemote.current) { fromRemote.current = false; return; }
    // A change made here: note when, so a newer copy on this device is never replaced by an older one.
    const at = Date.now();
    setStamp(user.uid, 'changedAt', at);
    pending.current = { uid: user.uid, data, at };
    if (!syncReady.current) return;
    setCloudState('saving');
    const t = setTimeout(flushCloud, 300);
    return () => clearTimeout(t);
  }, [data, user, queueSync, flushCloud]);

  // Upload right away when the tab is hidden or closed, and retry every 20 s after a failure.
  useEffect(() => {
    if (!cloudEnabled) return undefined;
    const now = () => { if (document.visibilityState === 'hidden') flushCloud(); };
    window.addEventListener('pagehide', flushCloud);
    document.addEventListener('visibilitychange', now);
    const retry = setInterval(() => { if (pending.current) flushCloud(); }, 20000);
    return () => { window.removeEventListener('pagehide', flushCloud); document.removeEventListener('visibilitychange', now); clearInterval(retry); };
  }, [flushCloud]);
  useEffect(() => { saveUi({ navOpen, tone, view }); }, [navOpen, tone, view]);

  // Email login: each person gets their own private copy. Signed out = nothing shown.
  useEffect(() => {
    if (!cloudEnabled) return undefined;
    let stop = () => {};
    watchUser(async (u) => {
      syncReady.current = false;
      if (!u) { pending.current = null; fromRemote.current = true; setUser(null); setData(emptyData()); setView('today'); setAuth('out'); return; }
      setUser(u);
      const local = loadData(u.uid); // this person's copy on this device, while the account loads
      fromRemote.current = true;
      setData(local);
      setAuth('in');
      setCloudState('saving');
      try {
        const pulled = await pullData(u.uid);
        const remote = pulled && pulled.data;
        if (remote && Array.isArray(remote.pages)) {
          const localAt = getStamp(u.uid, 'changedAt');
          const pushedAt = getStamp(u.uid, 'pushedAt');
          const localHasUnsent = localAt > pushedAt;
          const same = JSON.stringify(remote.pages) === JSON.stringify(local.pages);
          if (localHasUnsent && localAt > pulled.updatedAt && !same) {
            // This device has newer changes that never reached the account: keep them and upload them.
            saveSafety(u.uid, remote, 'the copy in your account');
            await pushData(u.uid, local, localAt);
            setStamp(u.uid, 'pushedAt', localAt);
          } else {
            if (!same && local.pages.length) saveSafety(u.uid, local, 'the copy on this device');
            fromRemote.current = true;
            setData(remote);
            setStamp(u.uid, 'pushedAt', pulled.updatedAt);
            setStamp(u.uid, 'changedAt', pulled.updatedAt);
          }
        } else {
          // Brand-new account. If this browser has tasks from before logins existed, offer to bring them in.
          let offered = false;
          try { offered = localStorage.getItem('todone.legacyOffered') === '1'; } catch { /* ignore */ }
          const old = offered ? null : loadData(null, null);
          const hasTasks = old && old.pages && old.pages.some((p) => p.projects.some((pr) => pr.tasks.length));
          if (hasTasks) { try { localStorage.setItem('todone.legacyOffered', '1'); } catch { /* ignore */ } }
          const fresh = loadData(u.uid);
          const at = await pushData(u.uid, fresh);
          setStamp(u.uid, 'pushedAt', at);
          if (hasTasks) {
            setConfirm({
              title: 'Bring your tasks into this account?',
              body: 'This browser has tasks saved from before you signed in. Add them to your new account?',
              yes: 'Bring them in',
              onYes: () => { setData(old.sample ? stripTasks(old) : old); try { localStorage.removeItem('todone.v1'); } catch { /* ignore */ } },
            });
          }
        }
        setCloudState('saved');
      } catch { setCloudState('error'); /* offline or blocked: keep this device's copy */ }
      syncReady.current = true;
    }).then((s) => { stop = s; });
    return () => stop();
  }, []);

  // ---------- data updates ----------
  const edit = useCallback((fn) => setData((d) => ({ ...fn(d), sample: d.sample, tourDone: d.tourDone, quoteVibes: d.quoteVibes })), []);
  const mapPage = (d, pageId, fn) => ({ ...d, pages: d.pages.map((p) => (p.id === pageId ? fn(p) : p)) });
  const mapProj = (p, projId, fn) => ({ ...p, projects: p.projects.map((pr) => (pr.id === projId ? fn(pr) : pr)) });

  const act = useMemo(() => ({
    updateTask: (pageId, projId, taskId, patch) => edit((d) => mapPage(d, pageId, (p) => mapProj(p, projId, (pr) => ({
      ...pr, tasks: pr.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
    })))),
    toggleTask: (pageId, projId, taskId) => edit((d) => mapPage(d, pageId, (p) => mapProj(p, projId, (pr) => ({
      ...pr, tasks: pr.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done, doneAt: !t.done ? todayIso() : null } : t)),
    })))),
    removeTask: (pageId, projId, taskId) => edit((d) => mapPage(d, pageId, (p) => mapProj(p, projId, (pr) => ({
      ...pr, tasks: pr.tasks.filter((t) => t.id !== taskId),
    })))),
    askDeleteTask: (pageId, projId, task, after) => setConfirm({
      title: 'Delete this task?', body: '“' + task.text + '” will be removed for good. To keep it as done instead, tick it off.', yes: 'Delete task',
      onYes: () => {
        edit((d) => mapPage(d, pageId, (p) => mapProj(p, projId, (pr) => ({ ...pr, tasks: pr.tasks.filter((t) => t.id !== task.id) }))));
        if (after) after();
      },
    }),
    addTask: (pageId, projId, text, due) => edit((d) => mapPage(d, pageId, (p) => mapProj(p, projId, (pr) => {
      const i = pr.tasks.findIndex((t) => t.done);
      const tasks = [...pr.tasks];
      tasks.splice(i < 0 ? tasks.length : i, 0, newTask(text, due || ''));
      return { ...pr, tasks };
    }))),
    moveTask: (pageId, fromProj, taskId, toProj, beforeId) => edit((d) => mapPage(d, pageId, (p) => {
      let moved = null;
      const stripped = p.projects.map((pr) => (pr.id !== fromProj ? pr : {
        ...pr, tasks: pr.tasks.filter((t) => { if (t.id === taskId) { moved = t; return false; } return true; }),
      }));
      if (!moved) return p;
      return {
        ...p,
        projects: stripped.map((pr) => {
          if (pr.id !== toProj) return pr;
          const tasks = [...pr.tasks];
          let i = beforeId ? tasks.findIndex((t) => t.id === beforeId) : -1;
          if (i < 0) { i = tasks.findIndex((t) => t.done); if (i < 0 || moved.done) i = tasks.length; }
          tasks.splice(i, 0, moved);
          return { ...pr, tasks };
        }),
      };
    })),
    addPage: (name) => {
      const id = uid('sp');
      edit((d) => ({ ...d, pages: [...d.pages, { id, name, color: COLORS[d.pages.length % COLORS.length], projects: [{ id: uid('pr'), name: 'First project', tasks: [] }] }] }));
      setView(id);
    },
    renamePage: (pageId, name) => edit((d) => mapPage(d, pageId, (p) => ({ ...p, name }))),
    recolorPage: (pageId, color) => edit((d) => mapPage(d, pageId, (p) => ({ ...p, color }))),
    deletePage: (pageId) => setConfirm({
      title: 'Delete this space?', body: 'All its projects and tasks go with it.', yes: 'Delete space',
      onYes: () => { edit((d) => ({ ...d, pages: d.pages.filter((p) => p.id !== pageId) })); setView('today'); },
    }),
    addProject: (pageId, name) => edit((d) => mapPage(d, pageId, (p) => ({ ...p, projects: [...p.projects, { id: uid('pr'), name, tasks: [] }] }))),
    renameProject: (pageId, projId, name) => edit((d) => mapPage(d, pageId, (p) => mapProj(p, projId, (pr) => ({ ...pr, name })))),
    deleteProject: (pageId, projId) => setConfirm({
      title: 'Delete this project?', body: 'Its tasks will be deleted too.', yes: 'Delete project',
      onYes: () => edit((d) => mapPage(d, pageId, (p) => ({ ...p, projects: p.projects.filter((pr) => pr.id !== projId) }))),
    }),
    openNote: (pageId, projId, taskId) => setNoteFor({ pageId, projId, taskId }),
    openPicker: (cfg) => setPicker(cfg),
    openReport: (pageId) => setReportFor(pageId),
    exportBackup: () => exportBackup(data),
    importBackup: (file) => readBackup(file)
      .then((d) => setConfirm({ title: 'Restore this backup?', body: 'It replaces everything currently in the app.', yes: 'Restore', onYes: () => { setData(d); setView('today'); } }))
      .catch(() => setConfirm({ title: 'That file is not a to done. backup', body: 'Pick a .json file you downloaded from Backup & settings.', yes: 'OK', onYes: () => {} })),
    startFresh: () => setConfirm({
      title: 'Clear all tasks?', body: 'Every task is deleted. Your spaces and project names stay. Download a backup first if you want to keep anything.', yes: 'Clear tasks',
      onYes: () => { setData((d) => stripTasks(d)); setView('today'); },
    }),
    startTour: () => { setView('today'); setTour(true); },
    changeVibe: () => setVibe('edit'),
    loadSample: () => setConfirm({
      title: 'Load the sample tasks?', body: 'They replace what is in the app now.', yes: 'Load samples',
      onYes: () => { setData(sampleData()); setView('today'); },
    }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [edit, data]);

  // First visit for this person: run the tour once (remembered on this device and in their account).
  const tourKey = 'todone.tour.' + (user ? user.uid : 'device');
  useEffect(() => {
    if (auth !== 'in' && auth !== 'none') return undefined;
    if (tourChecked.current === tourKey) return undefined;
    const t = setTimeout(() => {
      tourChecked.current = tourKey;
      let seen = false;
      try { seen = localStorage.getItem(tourKey) === '1'; } catch { /* ignore */ }
      if (!seen && !dataRef.current.tourDone) {
        setView('today');
        // New here: ask what kind of quotes they want first, then show the tour.
        if (!dataRef.current.quoteVibes) setVibe('first'); else setTour(true);
      }
    }, 900);
    return () => clearTimeout(t);
  }, [auth, tourKey]);
  const closeTour = () => {
    setTour(false);
    try { localStorage.setItem(tourKey, '1'); } catch { /* ignore */ }
    setData((d) => (d.tourDone ? d : { ...d, tourDone: true }));
  };

  // ---------- derived ----------
  const seed = useMemo(() => personalSeed(user ? user.uid : null), [user]);
  const page = data.pages.find((p) => p.id === view);

  let todayCount = 0;
  data.pages.forEach((p) => p.projects.forEach((pr) => pr.tasks.forEach((t) => {
    if (!t.done && t.due && diffDays(t.due) <= 0) todayCount++;
  })));

  const find = (ids) => {
    if (!ids) return null;
    const p = data.pages.find((x) => x.id === ids.pageId);
    const pr = p && p.projects.find((x) => x.id === ids.projId);
    const t = pr && pr.tasks.find((x) => x.id === ids.taskId);
    return t ? { p, pr, t } : null;
  };
  const note = find(noteFor);
  const pickTask = picker && picker.mode === 'task' ? find(picker) : null;
  const reportPage = data.pages.find((p) => p.id === reportFor);

  const desktop = {
    state: desk.state,
    canOpen: Boolean(desk.api && desk.api.install && desk.api.install.open),
    install: () => desk.api.install.request().then((r) => { if (r === 'installed') setDesk((x) => ({ ...x, state: 'installed' })); }).catch(() => {}),
    open: () => desk.api.install.open().catch(() => {}),
  };

  const cloud = {
    acct,
    enabled: cloudEnabled,
    state: cloudState,
    safety: user ? loadSafety(user.uid) : null,
    restoreSafety: () => {
      const s = user && loadSafety(user.uid);
      if (!s) return;
      setConfirm({
        title: 'Bring back the other copy?',
        body: 'This swaps your tasks for ' + s.label + ', saved ' + new Date(s.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '. What you have now is kept as the other copy, so you can swap back.',
        yes: 'Bring it back',
        onYes: () => { saveSafety(user.uid, dataRef.current, 'the copy you swapped away'); setData(s.data); },
      });
    },
    user,
    signOut: () => signOut(),
  };

  if (auth === 'loading') return <div className="splash"><div className="logo"><span className="logo-to">to</span> done<span className="logo-dot">.</span></div></div>;
  if (auth === 'out') return <div className="app"><LoginScreen /></div>;

  return (
    <div className="app">
      <Sidebar data={data} view={view} setView={setView} open={navOpen} setOpen={setNavOpen} todayCount={todayCount} act={act} cloud={cloud} desktop={desktop} />
      <main className="main">
        {page ? <SpaceView key={page.id} page={page} act={act} /> : <TodayView data={data} act={act} seed={seed} vibes={data.quoteVibes} />}
      </main>

      {note && <NoteModal page={note.p} project={note.pr} task={note.t} act={act} onClose={() => setNoteFor(null)} />}
      {picker && (
        <DatePicker
          label={picker.label}
          value={pickTask ? pickTask.t.due : picker.due}
          onPick={(v) => {
            if (picker.mode === 'task') act.updateTask(picker.pageId, picker.projId, picker.taskId, { due: v });
            else if (picker.onPick) picker.onPick(v);
          }}
          onClose={() => setPicker(null)}
        />
      )}
      {confirm && <ConfirmDialog {...confirm} onClose={() => setConfirm(null)} />}
      {tour && <Tour onClose={closeTour} />}
      {vibe && (
        <VibePicker
          first={vibe === 'first'}
          initial={data.quoteVibes}
          onClose={() => setVibe(null)}
          onDone={(v) => { setData((d) => ({ ...d, quoteVibes: v })); const wasFirst = vibe === 'first'; setVibe(null); if (wasFirst) setTour(true); }}
        />
      )}
      {reportPage && <ReportModal page={reportPage} tone={tone} setTone={setTone} onClose={() => setReportFor(null)} />}
    </div>
  );
}
