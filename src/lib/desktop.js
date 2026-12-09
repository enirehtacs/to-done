// Desktop app support (only when opened from the Claude desktop app).
// Outside claude.ai this resolves null and nothing shows.

export async function getDesktop() {
  if (typeof window === 'undefined' || !window.claude || typeof window.claude.use !== 'function') return null;
  try { return await window.claude.use('desktop'); } catch { return null; }
}

// The app icon: a lime tick on a near-black rounded square.
export function drawIcon() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#0C0C0E';
  g.beginPath();
  g.roundRect(8, 8, 240, 240, 56);
  g.fill();
  g.strokeStyle = '#C6F432';
  g.lineWidth = 30;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(70, 134); g.lineTo(110, 174); g.lineTo(188, 88);
  g.stroke();
  return c.toDataURL('image/png');
}
