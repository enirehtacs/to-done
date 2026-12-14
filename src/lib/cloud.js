// Email login + sync with Firebase (free Spark plan).
// Paste the project's web config into src/firebaseConfig.js (it is safe to publish).
// The single-file build used inside Claude skips this and uses the Claude account instead.
import fileCfg from '../firebaseConfig.js';

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || fileCfg.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || fileCfg.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || fileCfg.projectId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || fileCfg.appId,
};

export const cloudEnabled = import.meta.env.MODE !== 'single' && Boolean(cfg.apiKey && cfg.projectId);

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
  await f.authMod.signInWithPopup(f.auth, new f.authMod.GoogleAuthProvider());
}

export async function signInEmail(email, password) {
  const f = await getFb();
  await f.authMod.signInWithEmailAndPassword(f.auth, email.trim(), password);
}

export async function signUpEmail(email, password) {
  const f = await getFb();
  await f.authMod.createUserWithEmailAndPassword(f.auth, email.trim(), password);
}

export async function resetPassword(email) {
  const f = await getFb();
  await f.authMod.sendPasswordResetEmail(f.auth, email.trim());
}

export async function signOut() {
  const f = await getFb();
  if (f) await f.authMod.signOut(f.auth);
}

// Returns { data, updatedAt } or null when the account has nothing saved yet.
export async function pullData(uid) {
  const f = await getFb();
  const snap = await f.store.getDoc(f.store.doc(f.db, 'users', uid));
  if (!snap.exists()) return null;
  const body = snap.data();
  return { data: body.data, updatedAt: Number(body.updatedAt) || 0 };
}

// Saves the whole copy. The JSON round trip drops undefined values, which Firestore refuses.
export async function pushData(uid, data, at = Date.now()) {
  const f = await getFb();
  await f.store.setDoc(f.store.doc(f.db, 'users', uid), { data: JSON.parse(JSON.stringify(data)), updatedAt: at });
  return at;
}

// Plain-English versions of Firebase's error codes.
export function authMessage(err) {
  const code = (err && err.code) || '';
  const map = {
    'auth/invalid-email': 'That email address doesn’t look right.',
    'auth/missing-password': 'Type a password.',
    'auth/weak-password': 'Use at least 6 characters for the password.',
    'auth/email-already-in-use': 'There’s already an account with this email. Sign in instead.',
    'auth/invalid-credential': 'Email or password is wrong.',
    'auth/wrong-password': 'Email or password is wrong.',
    'auth/user-not-found': 'No account with this email yet. Create one instead.',
    'auth/too-many-requests': 'Too many tries. Wait a minute and try again.',
    'auth/network-request-failed': 'No internet connection.',
    'auth/popup-closed-by-user': 'Google sign-in was closed before it finished.',
    'auth/operation-not-allowed': 'This sign-in method isn’t switched on in Firebase yet.',
    'auth/unauthorized-domain': 'This website isn’t on Firebase’s list of authorised domains yet.',
  };
  return map[code] || (err && err.message) || 'Something went wrong. Try again.';
}
