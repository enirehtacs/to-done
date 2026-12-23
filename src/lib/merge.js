// Combine two copies of someone's tasks without losing anything.
// Used when two devices both changed things before either saw the other's changes.
//
// - Every space, project and task carries "mt": when it was last changed. Where both copies
//   have the same item, the more recently changed version wins (so an old device can't undo
//   a rename made elsewhere). Its children are combined the same way.
// - Items that exist in only one copy are kept, unless they were deleted: deletions are recorded
//   in data.deleted ({ id: when }) so a combine doesn't bring them back.

const DAY = 86400000;

function newer(a, b) { return (b.mt || 0) > (a.mt || 0) ? b : a; }

function mergeList(mine = [], theirs = [], deleted = {}, child = null) {
  const theirsById = new Map((theirs || []).filter((x) => x && x.id).map((x) => [x.id, x]));
  const seen = new Set();
  const out = [];
  const keep = (x) => !(deleted[x.id] && deleted[x.id] >= (x.mt || 0));
  for (const a of mine || []) {
    if (!a || !a.id) continue;
    seen.add(a.id);
    const b = theirsById.get(a.id);
    let item = b ? newer(a, b) : a;
    if (b && child) {
      // Children are combined in the order of the more recently changed copy (e.g. a reordered space).
      const other = item === a ? b : a;
      item = { ...item, [child.key]: child.merge(item[child.key], other[child.key], deleted) };
    }
    if (keep(item)) out.push(item);
  }
  for (const b of theirs || []) {
    if (b && b.id && !seen.has(b.id) && keep(b)) out.push(b);
  }
  return out;
}

const mergeTasks = (a, b, del) => mergeList(a, b, del);
const mergeProjects = (a, b, del) => mergeList(a, b, del, { key: 'tasks', merge: mergeTasks });
const mergePages = (a, b, del) => mergeList(a, b, del, { key: 'projects', merge: mergeProjects });

export function mergeData(mine, theirs) {
  if (!theirs || !Array.isArray(theirs.pages)) return mine;
  if (!mine || !Array.isArray(mine.pages)) return theirs;
  const deleted = { ...(theirs.deleted || {}), ...(mine.deleted || {}) };
  for (const [id, at] of Object.entries(theirs.deleted || {})) deleted[id] = Math.max(at, deleted[id] || 0);
  return {
    ...theirs,
    ...mine,
    tourDone: Boolean(mine.tourDone || theirs.tourDone),
    quoteVibes: mine.quoteVibes || theirs.quoteVibes,
    deleted: pruneDeleted(deleted),
    pages: onePlacePerTask(mergePages(mine.pages, theirs.pages, deleted)),
  };
}

// A task moved to another project on one device would otherwise appear in both projects.
// Keep it only where its most recent version is.
function onePlacePerTask(pages) {
  const best = new Map();
  pages.forEach((p) => p.projects.forEach((pr) => pr.tasks.forEach((t) => {
    const b = best.get(t.id);
    if (!b || (t.mt || 0) > (b.t.mt || 0)) best.set(t.id, { t, pr: pr.id });
  })));
  return pages.map((p) => ({ ...p, projects: p.projects.map((pr) => ({ ...pr, tasks: pr.tasks.filter((t) => best.get(t.id).pr === pr.id && best.get(t.id).t === t) })) }));
}

// Mark every item as changed now (used when restoring a version or a backup, so other devices take it).
export function touchAll(d, at = Date.now()) {
  return { ...d, pages: d.pages.map((p) => ({ ...p, mt: at, projects: p.projects.map((pr) => ({ ...pr, mt: at, tasks: pr.tasks.map((t) => ({ ...t, mt: at })) })) })) };
}

// Record deletions so a combine with another device's copy doesn't bring them back.
export function withDeleted(d, ids, at = Date.now()) {
  const deleted = { ...(d.deleted || {}) };
  ids.forEach((id) => { deleted[id] = at; });
  return { ...d, deleted: pruneDeleted(deleted) };
}

// Forget deletions older than 30 days.
export function pruneDeleted(deleted) {
  const cut = Date.now() - 30 * DAY;
  const out = {};
  for (const [id, at] of Object.entries(deleted || {})) if (at > cut) out[id] = at;
  return out;
}

export function countTasks(d) {
  if (!d || !Array.isArray(d.pages)) return 0;
  return d.pages.reduce((a, p) => a + (p.projects || []).reduce((b, pr) => b + (pr.tasks || []).length, 0), 0);
}
