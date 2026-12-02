/** Ikon SVG kecil untuk UI (gaya sama dengan art game: garis tepi gelap). */
const INK = '#2b1a0e';

export const ICON = {
  heart: (full = true) =>
    `<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 28 C6 21 2 15 2 9.5 C2 5 5.5 2 9.5 2 C12.5 2 14.8 3.8 16 6 C17.2 3.8 19.5 2 22.5 2 C26.5 2 30 5 30 9.5 C30 15 26 21 16 28 Z" fill="${full ? '#ff3b4a' : '#7a6a5e'}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>${full ? '<ellipse cx="9.5" cy="9" rx="3.4" ry="2.4" fill="#ffb3ba" transform="rotate(-30 9.5 9)"/>' : ''}</svg>`,
  stopwatch: `<svg viewBox="0 0 32 34" aria-hidden="true"><rect x="12" y="1" width="8" height="5" rx="2" fill="#ff8a1f" stroke="${INK}" stroke-width="2.4"/><circle cx="16" cy="19" r="13" fill="#fff4dc" stroke="${INK}" stroke-width="2.8"/><circle cx="16" cy="19" r="9.5" fill="none" stroke="#ffd23f" stroke-width="2.4"/><path d="M16 19 V12 M16 19 L21 22" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/></svg>`,
  star: `<svg viewBox="0 0 34 32" aria-hidden="true"><path d="M17 2 L21.5 11.5 L32 12.8 L24.3 20 L26.3 30.4 L17 25.3 L7.7 30.4 L9.7 20 L2 12.8 L12.5 11.5 Z" fill="#ffd23f" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M13 13 L16.5 7" stroke="#fff7c2" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1.6" fill="#fff"/><rect x="14" y="4" width="5" height="16" rx="1.6" fill="#fff"/></svg>`,
  play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5 L19.5 12 L7 19.5 Z" fill="#fff" stroke-linejoin="round"/></svg>`,
  crosshair: `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="10.5" fill="none" stroke="#fff" stroke-width="3"/><circle cx="16" cy="16" r="3" fill="#fff"/><path d="M16 1.5 V8 M16 24 V30.5 M1.5 16 H8 M24 16 H30.5" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`,
};
