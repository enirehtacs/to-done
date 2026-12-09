import { useEffect, useRef, useState } from 'react';
import { PALETTE } from '../lib/data.js';

// The coloured square next to a space. Click it to pick a new colour.
export default function ColorPicker({ color, name, onPick }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  return (
    <span className="cpick" ref={wrap}>
      <button
        className={'cpick-btn' + (open ? ' is-open' : '')}
        style={{ '--c': color }}
        onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
        aria-label={'Change colour of ' + name}
        aria-expanded={open}
        title="Change colour"
      >
        <span className="cpick-dot" />
      </button>
      {open && (
        <div className="cpick-pop" role="listbox" aria-label={'Colours for ' + name}>
          {PALETTE.map((c) => (
            <button
              key={c.hex}
              role="option"
              aria-selected={c.hex.toLowerCase() === (color || '').toLowerCase()}
              aria-label={c.name}
              title={c.name}
              className={'cpick-swatch' + (c.hex.toLowerCase() === (color || '').toLowerCase() ? ' is-on' : '')}
              style={{ '--c': c.hex }}
              onClick={(e) => { e.stopPropagation(); onPick(c.hex); setOpen(false); }}
            />
          ))}
        </div>
      )}
    </span>
  );
}
