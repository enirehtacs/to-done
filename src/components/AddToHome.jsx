import { useEffect, useState } from 'react';
import { Close } from './Icons.jsx';
import iconUrl from '../assets/icon-192.png';

const KEY = 'todone.a2hs.dismissed';

// Android/desktop Chrome fire this event when the site can be installed in one tap.
let deferred = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
}

function detect() {
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const touch = window.matchMedia('(pointer: coarse)').matches;
  return { ios, android, standalone, mobile: ios || android || touch };
}

const ShareIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12M8 7l4-4 4 4" /><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" />
  </svg>
);

export default function AddToHome() {
  const [env] = useState(detect);
  const [canPrompt, setCanPrompt] = useState(Boolean(deferred));
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } });
  const [steps, setSteps] = useState(false);

  useEffect(() => {
    const on = (e) => { e.preventDefault(); deferred = e; setCanPrompt(true); };
    const done = () => { deferred = null; setCanPrompt(false); dismiss(); };
    window.addEventListener('beforeinstallprompt', on);
    window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('beforeinstallprompt', on); window.removeEventListener('appinstalled', done); };
  }, []);

  function dismiss() {
    setHidden(true);
    try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ }
  }

  if (hidden || env.standalone || (!env.mobile && !canPrompt)) return null;

  const add = async () => {
    if (deferred) {
      deferred.prompt();
      const { outcome } = await deferred.userChoice.catch(() => ({ outcome: 'dismissed' }));
      deferred = null;
      setCanPrompt(false);
      if (outcome === 'accepted') dismiss();
      return;
    }
    setSteps(true);
  };

  return (
    <div className="a2hs">
      <img src={iconUrl} alt="" className="a2hs-icon" />
      <div className="a2hs-text">
        <b>Put to done. on your home screen</b>
        <span>Opens like an app, one tap away.</span>
      </div>
      <button className="btn-lime btn-sm" onClick={add}>{canPrompt ? 'Install' : 'Add'}</button>
      <button className="icon-btn icon-btn-ghost" onClick={dismiss} aria-label="Hide this tip"><Close size={14} /></button>

      {steps && (
        <div className="overlay" onClick={() => setSteps(false)}>
          <div className="confirm" role="dialog" aria-label="Add to home screen" onClick={(e) => e.stopPropagation()}>
            <h2>Add to home screen</h2>
            {env.ios ? (
              <ol className="a2hs-steps">
                <li>Open this page in <b>Safari</b>.</li>
                <li>Tap the <b>Share</b> button <span className="a2hs-glyph"><ShareIcon /></span> at the bottom (or top on iPad).</li>
                <li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li>
              </ol>
            ) : (
              <ol className="a2hs-steps">
                <li>Open this page in <b>Chrome</b>.</li>
                <li>Tap the <b>⋮</b> menu at the top right.</li>
                <li>Tap <b>Add to Home screen</b> (or <b>Install app</b>), then <b>Add</b>.</li>
              </ol>
            )}
            <div className="confirm-actions">
              <button className="btn-lime" onClick={() => setSteps(false)}>Got it</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
