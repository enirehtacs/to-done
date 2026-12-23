import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import TodayView from './components/TodayView.jsx';
import SpaceView from './components/SpaceView.jsx';
import { ConfirmDialog, DatePicker, HistoryModal, NoteModal, ReportModal } from './components/Modals.jsx';
import { COLORS, emptyData, newTask, personalSeed, sampleData, stripTasks, uid } from './lib/data.js';
import { diffDays, todayIso } from './lib/dates.js';
import { exportBackup, getStamp, loadData, loadSafety, loadUi, readBackup, saveData, saveSafety, saveUi, setStamp } from './lib/storage.js';
import { cloudEnabled, pullData, pushData, signOut, watchData, watchUser } from './lib/cloud.js';
import { mergeData, touchAll, withDeleted } from './lib/merge.js';
import LoginScreen from './components/LoginScreen.jsx';
import Tour from './components/Tour.jsx';
import VibePicker from './components/VibePicker.jsx';
import { connectClaude, dataToDocs, docsToData, histId, isHistId, stable } from './lib/claudeSync.js';
import { drawIcon, getDesktop } from './lib/desktop.js';

// Every space, project and task id in a copy (used to record what a restore removes).
function allIds(d) {
  return (d && d.pages ? d.pages : []).flatMap((p) => [p.id, ...p.projects.flatMap((pr) => [pr.id, ...pr.tasks.map((t) => t.id)])]);
}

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
  const [history, setHistory] = useState([]); // earlier versions kept in the account (one per day)
  const [historyOpen, setHistoryOpen] = useState(false);
  const baseAt = useRef(0); // the account version this device's copy is built on
  const flushing = useRef(false);
  const flushCloud = useCallback((force) => {
    const p = pending.current;
    // force = the tab is closing: send now even if an earlier save is still on its way
    // (this copy includes that save's changes too, and a clash is merged on the server side).
    if (!p || !syncReady.current || (flushing.current && force !== true)) return;
    pending.current = null;
    flushing.current = true;
    pushData(p.uid, p.data, p.at, baseAt.current, mergeData)
      .then((r) => {
        baseAt.current = r.savedAt;
        setStamp(p.uid, 'baseAt', r.savedAt);
        setStamp(p.uid, 'pushedAt', r.savedAt);
        setStamp(p.uid, 'changedAt', r.savedAt);
        if (r.merged) {
          // Another device saved in the meantime: show the combined copy here too.
          fromRemote.current = true;
          setData(r.data);
          saveData(r.data, p.uid);
        }
        if (!pending.current) setCloudState('saved');
      })
      .catch(() => { if (!pending.current) pending.current = p; setCloudState('error'); })
      .finally(() => { flushing.current = false; if (pending.current) setTimeout(flushCloud, 300); });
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
  const firstRun = useRef(true); // the copy loaded on opening is not a change made here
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
        if (!(k in want) && !isHistId(k)) { await c.col.doc(k).delete(); delete lastWritten.current[k]; }
      }
      const now = Date.now();
      setStamp('claude', 'pushedAt', now);
      // A copy for today's history (at most every 10 minutes); the oldest beyond 7 days is removed.
      if (now - getStamp('claude', 'histAt') > 600000) {
        await c.col.doc(histId(now)).set({ at: now, data: JSON.parse(JSON.stringify(d)) });
        setStamp('claude', 'histAt', now);
        const old = Object.keys(lastWritten.current).filter(isHistId).sort((x, y) => x.localeCompare(y));
        const keep = new Set(Object.keys(lastWritten.current).filter(isHistId)
          .map((k) => ({ k, t: new Date(k.slice(5)).getTime() })).sort((x, y) => y.t - x.t).slice(0, 7).map((x) => x.k));
        for (const k of old) if (!keep.has(k) && k !== histId(now)) { await c.col.doc(k).delete(); delete lastWritten.current[k]; }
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
        setHistory(snap.docs.filter((d) => d.exists && isHistId(d.id)).map((d) => d.data()).filter((h) => h && h.data).sort((x, y) => y.at - x.at));
        const local = dataRef.current;
        const localUnsent = getStamp('claude', 'changedAt') > getStamp('claude', 'pushedAt');
        if (!remoteReady.current) {
          remoteReady.current = true;
          lastWritten.current = stored;
          const remote = docsToData(snap.docs.filter((d) => !isHistId(d.id)));
          const hasRemote = snap.docs.some((d) => !isHistId(d.id));
          if (!hasRemote) {
            // First time on this account: keep this device's tasks and upload them.
            lastWritten.current = {};
            if (!local.sample && local.pages.length) queueSync(local);
            else setAcct('synced');
            return;
          }
          const same = stable(remote.pages) === stable(local.pages);
          if (!same && localUnsent && local.pages.length) {
            // This device has changes that never reached the account: combine both and upload.
            saveSafety('claude', remote, 'the copy in your Claude account');
            const merged = mergeData(local, remote);
            setData(merged);
            queueSync(merged);
            return;
          }
          if (!same) {
            if (local.pages.length) saveSafety('claude', local, 'the copy on this device');
            applyingRemote.current = true;
            setData(remote);
          }
          setAcct('synced');
          return;
        }
        if (localUnsent) return; // a local change is about to be saved; don't overwrite it
        lastWritten.current = stored;
        const remote = docsToData(snap.docs.filter((d) => !isHistId(d.id)));
        if (stable(remote.pages) !== stable(local.pages)) {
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
    else if (!cloudEnabled && !firstRun.current) setStamp('claude', 'changedAt', Date.now());
    firstRun.current = false;
    if (conn.current && remoteReady.current && getStamp('claude', 'changedAt') > getStamp('claude', 'pushedAt')) {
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
    const now = () => { if (document.visibilityState === 'hidden') flushCloud(true); };
    const closing = () => flushCloud(true);
    window.addEventListener('pagehide', closing);
    document.addEventListener('visibilitychange', now);
    const retry = setInterval(() => { if (pending.current) flushCloud(); }, 20000);
    return () => { window.removeEventListener('pagehide', closing); document.removeEventListener('visibilitychange', now); clearInterval(retry); };
  }, [flushCloud]);
  useEffect(() => { saveUi({ navOpen, tone, view }); }, [navOpen, tone, view]);

  // Email login: each person gets their own private copy. Signed out = nothing shown.
  useEffect(() => {
    if (!cloudEnabled) return undefined;
    let stop = () => {};
    let stopWatch = () => {};
    watchUser(async (u) => {
      syncReady.current = false;
      if (!u) { stopWatch(); stopWatch = () => {}; baseAt.current = 0; pending.current = null; fromRemote.current = true; setUser(null); setData(emptyData()); setView('today'); setAuth('out'); return; }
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
          if (localHasUnsent && !same) {
            // This device has changes that never reached the account: combine them with the account copy.
            saveSafety(u.uid, remote, 'the copy in your account');
            const r = await pushData(u.uid, local, localAt, getStamp(u.uid, 'baseAt'), mergeData);
            baseAt.current = r.savedAt;
            setStamp(u.uid, 'pushedAt', r.savedAt);
            setStamp(u.uid, 'changedAt', r.savedAt);
            if (r.merged) { fromRemote.current = true; setData(r.data); }
          } else {
            if (!same && local.pages.length) saveSafety(u.uid, local, 'the copy on this device');
            fromRemote.current = true;
            setData(remote);
            baseAt.current = pulled.updatedAt;
            setStamp(u.uid, 'pushedAt', pulled.updatedAt);
            setStamp(u.uid, 'changedAt', pulled.updatedAt);
          }
          setHistory(pulled.history || []);
        } else {
          // Brand-new account. If this browser has tasks from before logins existed, offer to bring them in.
          let offered = false;
          try { offered = localStorage.getItem('todone.legacyOffered') === '1'; } catch { /* ignore */ }
          const old = offered ? null : loadData(null, null);
          const hasTasks = old && old.pages && old.pages.some((p) => p.projects.some((pr) => pr.tasks.length));
          if (hasTasks) { try { localStorage.setItem('todone.legacyOffered', '1'); } catch { /* ignore */ } }
          const fresh = loadData(u.uid);
          const r = await pushData(u.uid, fresh);
          baseAt.current = r.savedAt;
          setStamp(u.uid, 'pushedAt', r.savedAt);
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
      } catch {
        // Offline or blocked: keep this device's copy. Its next save is merged with the account copy.
        baseAt.current = 0;
        setCloudState('error');
      }
      syncReady.current = true;
      // Live: pick up changes saved from other devices while this one is open.
      stopWatch();
      stopWatch = await watchData(u.uid, (remote) => {
        setHistory(remote.history || []);
        if (remote.updatedAt <= baseAt.current) return; // nothing new (or our own save)
        if (pending.current || flushing.current) return; // we have unsaved changes: the next save merges
        baseAt.current = remote.updatedAt;
        setStamp(u.uid, 'pushedAt', remote.updatedAt);
        setStamp(u.uid, 'changedAt', remote.updatedAt);
        fromRemote.current = true;
        setData(remote.data);
      });
    }).then((s) => { stop = s; });
    return () => { stop(); stopWatch(); };
  }, []);

  // ---------- data updates ----------
  const edit = useCallback((fn) => setData((d) => ({ ...fn(d), sample: d.sample, tourDone: d.tourDone, quoteVibes: d.quoteVibes })), []);
  const mapPage = (d, pageId, fn) => ({ ...d, pages: d.pages.map((p) => (p.id === pageId ? fn(p) : p)) });
  const mapProj = (p, projId, fn) => ({ ...p, projects: p.projects.map((pr) => (pr.id === projId ? fn(pr) : pr)) });

  const act = useMemo(() => ({
    updateTask: (pageId, projId, taskId, patch) => edit((d) => mapPage(d, pageId, (p) => mapProj(p, projId, (pr) => ({
      ...pr, tasks: pr.tasks.map((t) => (t.id === taskId ? { ...t, ...patch, mt: Date.now() } : t)),
    })))),
    toggleTask: (pageId, projId, taskId) => edit((d) => mapPage(d, pageId, (p) => mapProj(p, projId, (pr) => ({
      ...pr, tasks: pr.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done, doneAt: !t.done ? todayIso() : null, mt: Date.now() } : t)),
    })))),
    removeTask: (pageId, projId, taskId) => edit((d) => mapPage(withDeleted(d, [taskId]), pageId, (p) => mapProj(p, projId, (pr) => ({
      ...pr, tasks: pr.tasks.filter((t) => t.id !== taskId),
    })))),
    askDeleteTask: (pageId, projId, task, after) => setConfirm({
      title: 'Delete this task?', body: '“' + task.text + '” will be removed for good. To keep it as done instead, tick it off.', yes: 'Delete task',
      onYes: () => {
        edit((d) => mapPage(withDeleted(d, [task.id]), pageId, (p) => mapProj(p, projId, (pr) => ({ ...pr, tasks: pr.tasks.filter((t) => t.id !== task.id) }))));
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
        ...pr, tasks: pr.tasks.filter((t) => { if (t.id === taskId) { moved = { ...t, mt: Date.now() }; return false; } return true; }),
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
      edit((d) => ({ ...d, pages: [...d.pages, { id, name, mt: Date.now(), color: COLORS[d.pages.length % COLORS.length], projects: [{ id: uid('pr'), name: 'First project', mt: Date.now(), tasks: [] }] }] }));
      setView(id);
    },
    renamePage: (pageId, name) => edit((d) => mapPage(d, pageId, (p) => ({ ...p, name, mt: Date.now() }))),
    recolorPage: (pageId, color) => edit((d) => mapPage(d, pageId, (p) => ({ ...p, color, mt: Date.now() }))),
    deletePage: (pageId) => setConfirm({
      title: 'Delete this space?', body: 'All its projects and tasks go with it.', yes: 'Delete space',
      onYes: () => { edit((d) => ({ ...withDeleted(d, [pageId]), pages: d.pages.filter((p) => p.id !== pageId) })); setView('today'); },
    }),
    moveProject: (pageId, projId, targetId) => edit((d) => mapPage(d, pageId, (p) => {
      const from = p.projects.findIndex((pr) => pr.id === projId);
      const to = p.projects.findIndex((pr) => pr.id === targetId);
      if (from < 0 || to < 0 || from === to) return p;
      const projects = [...p.projects];
      const [moved] = projects.splice(from, 1);
      projects.splice(to, 0, moved);
      return { ...p, projects, mt: Date.now() };
    })),
    addProject: (pageId, name) => edit((d) => mapPage(d, pageId, (p) => ({ ...p, projects: [...p.projects, { id: uid('pr'), name, mt: Date.now(), tasks: [] }] }))),
    renameProject: (pageId, projId, name) => edit((d) => mapPage(d, pageId, (p) => mapProj(p, projId, (pr) => ({ ...pr, name, mt: Date.now() })))),
    deleteProject: (pageId, projId) => setConfirm({
      title: 'Delete this project?', body: 'Its tasks will be deleted too.', yes: 'Delete project',
      onYes: () => edit((d) => mapPage(withDeleted(d, [projId]), pageId, (p) => ({ ...p, projects: p.projects.filter((pr) => pr.id !== projId) }))),
    }),
    openNote: (pageId, projId, taskId) => setNoteFor({ pageId, projId, taskId }),
    openPicker: (cfg) => setPicker(cfg),
    openReport: (pageId) => setReportFor(pageId),
    exportBackup: () => exportBackup(data),
    importBackup: (file) => readBackup(file)
      .then((d) => setConfirm({ title: 'Restore this backup?', body: 'It replaces everything currently in the app.', yes: 'Restore', onYes: () => { setData((cur) => withDeleted(touchAll(d), allIds(cur).filter((id) => !allIds(d).includes(id)))); setView('today'); } }))
      .catch(() => setConfirm({ title: 'That file is not a to done. backup', body: 'Pick a .json file you downloaded from Backup & settings.', yes: 'OK', onYes: () => {} })),
    startFresh: () => setConfirm({
      title: 'Clear all tasks?', body: 'Every task is deleted. Your spaces and project names stay. Download a backup first if you want to keep anything.', yes: 'Clear tasks',
      onYes: () => { setData((d) => withDeleted(stripTasks(d), d.pages.flatMap((p) => p.projects.flatMap((pr) => pr.tasks.map((t) => t.id))))); setView('today'); },
    }),
    startTour: () => { setView('today'); setTour(true); },
    changeVibe: () => setVibe('edit'),
    loadSample: () => setConfirm({
      title: 'Load the sample tasks?', body: 'They replace what is in the app now.', yes: 'Load samples',
      onYes: () => { setData((cur) => withDeleted(sampleData(), allIds(cur))); setView('today'); },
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
    hasHistory: history.length > 0,
    openHistory: () => setHistoryOpen(true),
    safety: user ? loadSafety(user.uid) : (!cloudEnabled ? loadSafety('claude') : null),
    restoreSafety: () => {
      const scope = user ? user.uid : 'claude';
      const s = loadSafety(scope);
      if (!s) return;
      setConfirm({
        title: 'Bring back the other copy?',
        body: 'This swaps your tasks for ' + s.label + ', saved ' + new Date(s.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '. What you have now is kept as the other copy, so you can swap back.',
        yes: 'Bring it back',
        onYes: () => { saveSafety(scope, dataRef.current, 'the copy you swapped away'); setData((cur) => withDeleted(touchAll(s.data), allIds(cur).filter((id) => !allIds(s.data).includes(id)))); },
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
      {historyOpen && (
        <HistoryModal
          history={history}
          onClose={() => setHistoryOpen(false)}
          onRestore={(h) => setConfirm({
            title: 'Restore this version?',
            body: 'Your tasks go back to how they were on ' + new Date(h.at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '. What you have now is saved as a version too, so you can undo this.',
            yes: 'Restore',
            onYes: () => { saveSafety(user ? user.uid : 'claude', dataRef.current, 'the copy before you restored a version'); setData((cur) => withDeleted(touchAll(h.data), allIds(cur).filter((id) => !allIds(h.data).includes(id)))); setHistoryOpen(false); },
          })}
        />
      )}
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
