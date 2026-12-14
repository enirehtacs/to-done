// Sync through the Claude artifact store when the app runs as a claude.ai artifact.
// Each person's tasks live in their own private folder: data/users/<their id>/
//   meta          -> { order: [spaceIds], sample }
//   <spaceId>     -> { space: {...one space with its projects and tasks...} }
// Outside claude.ai (e.g. GitHub Pages) this does nothing and the app stays local.

export async function connectClaude() {
  if (typeof window === 'undefined' || !window.claude || typeof window.claude.use !== 'function') return null;
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return null;
    const id = await user.id();
    if (!id) return null;
    return { db, col: db.collection('data/users/' + id) };
  } catch {
    return null;
  }
}

const safeId = (s) => String(s).replace(/[^A-Za-z0-9_\-.~:@+]/g, '_').slice(0, 150);

export function docsToData(docs) {
  const meta = docs.find((d) => d.id === 'meta');
  const spaces = {};
  docs.forEach((d) => {
    if (d.id === 'meta' || d.id.startsWith('hist-') || !d.exists) return;
    const body = d.data();
    if (body && body.space && body.space.id) spaces[d.id] = body.space;
  });
  const order = (meta && meta.exists && Array.isArray(meta.data().order)) ? meta.data().order : Object.keys(spaces);
  const pages = order.map((k) => spaces[k]).filter(Boolean);
  Object.keys(spaces).forEach((k) => { if (!order.includes(k)) pages.push(spaces[k]); });
  const m = meta && meta.exists ? meta.data() : {};
  return { version: 1, sample: Boolean(m.sample), tourDone: Boolean(m.tourDone), ...(Array.isArray(m.quoteVibes) ? { quoteVibes: m.quoteVibes } : {}), pages };
}

// What each document should contain for a given data object.
export function dataToDocs(data) {
  const out = { meta: { order: data.pages.map((p) => safeId(p.id)), sample: Boolean(data.sample), tourDone: Boolean(data.tourDone), ...(data.quoteVibes ? { quoteVibes: data.quoteVibes } : {}) } };
  data.pages.forEach((p) => { out[safeId(p.id)] = { space: p }; });
  return out;
}

// JSON with sorted keys, so the same data always gives the same string.
export function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}

// Daily history docs ("hist-YYYY-M-D") live beside the space docs.
export const isHistId = (id) => id.startsWith('hist-');
export function histId(ms) { const d = new Date(ms); return 'hist-' + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
