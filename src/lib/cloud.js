// Optional cloud sync with Firebase (free Spark plan).
// If the VITE_FIREBASE_* values are not set, the app runs in local-only mode.
const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const cloudEnabled = Boolean(cfg.apiKey && cfg.projectId);

let fb = null;
async function getFb() {
  if (!cloudEnabled) return null;
  if (fb) return fb;
  const [{ initializeApp }, auth, store] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);
  const app = initializeApp(cfg);
  fb = { auth: auth.getAuth(app), authMod: auth, db: store.getFirestore(app), store };
  return fb;
}

export async function watchUser(cb) {
  const f = await getFb();
  if (!f) return () => {};
  return f.authMod.onAuthStateChanged(f.auth, cb);
}

export async function signIn() {
  const f = await getFb();
  if (!f) return;
  await f.authMod.signInWithPopup(f.auth, new f.authMod.GoogleAuthProvider());
}

export async function signOut() {
  const f = await getFb();
  if (f) await f.authMod.signOut(f.auth);
}

export async function pullData(uid) {
  const f = await getFb();
  const snap = await f.store.getDoc(f.store.doc(f.db, 'users', uid));
  return snap.exists() ? snap.data().data : null;
}

export async function pushData(uid, data) {
  const f = await getFb();
  await f.store.setDoc(f.store.doc(f.db, 'users', uid), { data, updatedAt: Date.now() });
}
