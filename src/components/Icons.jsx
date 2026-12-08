const base = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export const Sun = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...base} stroke="#C6F432" strokeWidth="2">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
export const Plus = ({ size = 14, w = 2.4 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...base} strokeWidth={w}><path d="M12 5v14M5 12h14" /></svg>
);
export const ChevLeft = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...base} strokeWidth="2.4"><path d="M15 6l-6 6 6 6" /></svg>
);
export const ChevRight = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...base} strokeWidth="2.4"><path d="M9 6l6 6-6 6" /></svg>
);
export const Close = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...base} strokeWidth="2.6"><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const Check = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" {...base} stroke="#0C0C0E" strokeWidth="4"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
export const Note = ({ filled }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...base} strokeWidth="2" fill={filled ? 'rgba(255,232,115,0.25)' : 'none'}>
    <path d="M4 4h16v10l-6 6H4z" /><path d="M14 20v-6h6" fill="none" />
  </svg>
);
export const Shuffle = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" {...base} strokeWidth="2.2"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></svg>
);
export const Calendar = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" {...base} strokeWidth="2.2"><rect x="3.5" y="5" width="17" height="15" rx="4" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
);
export const Trash = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...base} strokeWidth="2.2"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
);
export const Grip = () => (
  <svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor" aria-hidden="true">
    <circle cx="2.5" cy="3" r="1.5" /><circle cx="7.5" cy="3" r="1.5" /><circle cx="2.5" cy="8" r="1.5" />
    <circle cx="7.5" cy="8" r="1.5" /><circle cx="2.5" cy="13" r="1.5" /><circle cx="7.5" cy="13" r="1.5" />
  </svg>
);
export const Gear = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...base} strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
);
