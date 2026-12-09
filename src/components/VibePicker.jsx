import { useState } from 'react';
import { VIBES } from '../lib/data.js';
import { Check } from './Icons.jsx';

// "What kind of inspo do you need?" Shown when someone joins, and from Backup & settings.
export default function VibePicker({ initial, first, onDone, onClose }) {
  const [picked, setPicked] = useState(() => (initial && initial.length ? initial : []));
  const all = picked.length === VIBES.length;
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div className="overlay overlay-top vibe-overlay" onClick={first ? undefined : onClose}>
      <div className="vibe" role="dialog" aria-label="Choose your daily quote vibe" onClick={(e) => e.stopPropagation()}>
        {first && <div className="logo vibe-logo"><span className="logo-to">to</span> done<span className="logo-dot">.</span></div>}
        <h1>{first ? 'Welcome! Glad you’re here.' : 'Your quote vibe'}</h1>
        <p className="vibe-sub">
          {first ? 'First things first: what kind of inspo do you need each day? Pick one, a few, or the lot.' : 'Pick what kind of quote you want each day.'}
        </p>

        <div className="vibe-grid">
          {VIBES.map((v) => {
            const on = picked.includes(v.id);
            return (
              <button key={v.id} className={'vibe-card' + (on ? ' is-on' : '')} onClick={() => toggle(v.id)} aria-pressed={on}>
                <span className="vibe-tick">{on && <Check />}</span>
                <b>{v.name}</b>
                <span className="vibe-blurb">{v.blurb}</span>
                <span className="vibe-sample">“{v.quotes[1].text}”</span>
              </button>
            );
          })}
          <button className={'vibe-card vibe-mix' + (all ? ' is-on' : '')} onClick={() => setPicked(all ? [] : VIBES.map((v) => v.id))} aria-pressed={all}>
            <span className="vibe-tick">{all && <Check />}</span>
            <b>Mix of everything</b>
            <span className="vibe-blurb">A different flavour every day</span>
          </button>
        </div>

        <div className="vibe-foot">
          {!first && <button className="btn-ghost vibe-cancel" onClick={onClose}>Cancel</button>}
          <button className="btn-lime btn-big vibe-go" disabled={!picked.length} onClick={() => onDone(picked)}>
            {picked.length ? (first ? 'Continue' : 'Save') : 'Pick at least one'}
          </button>
        </div>
      </div>
    </div>
  );
}
