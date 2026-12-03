import { art, type ArtAsset } from './ArtAsset';

/**
 * Efek visual senjata. Semua berwarna cyan-putih (energi blaster) agar
 * konsisten dengan tangki energi di senjata.
 */

/** Kilatan moncong: titik (0,0) = ujung moncong, menyembur ke kanan. */
const muzzleFlash = art(
  'fx-muzzle',
  [-24, -64, 184, 128],
  `
  <ellipse cx="54" cy="0" rx="78" ry="44" fill="#7fe7ff" opacity="0.35"/>
  <path d="M0 0 L36 -40 L48 -14 L96 -56 L80 -10 L150 0 L80 10 L96 56 L48 14 L36 40 Z" fill="#7fe7ff" stroke="#2f8cff" stroke-width="5" stroke-linejoin="round"/>
  <path d="M6 0 L38 -22 L50 -7 L104 -16 L66 0 L104 16 L50 7 L38 22 Z" fill="#e6fdff"/>
  <circle cx="14" cy="0" r="18" fill="#ffffff"/>
`,
);

/** Cahaya lembut bulat (dipakai untuk charge di moncong). */
const glow = art(
  'fx-glow',
  [-60, -60, 120, 120],
  `
  <defs>
    <radialGradient id="g" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#ffffff" stop-opacity="1"/>
      <stop offset="0.3" stop-color="#bff6ff" stop-opacity="0.9"/>
      <stop offset="0.65" stop-color="#7fe7ff" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#2f8cff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="0" cy="0" r="60" fill="url(#g)"/>
`,
);

/** Percikan kecil berbentuk bintang 4 sudut. */
const spark = art(
  'fx-spark',
  [-20, -20, 40, 40],
  `<path d="M0 -18 Q 3 -3 18 0 Q 3 3 0 18 Q -3 3 -18 0 Q -3 -3 0 -18 Z" fill="#e6fdff" stroke="#7fe7ff" stroke-width="2"/>`,
);

/**
 * Proyektil energi: kepala terang di (0,0), ekor memudar ke kiri.
 * Diputar mengikuti arah terbang.
 */
const bolt = art(
  'fx-bolt',
  [-170, -30, 200, 60],
  `
  <defs>
    <linearGradient id="tail" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#2f8cff" stop-opacity="0"/>
      <stop offset="0.6" stop-color="#7fe7ff" stop-opacity="0.7"/>
      <stop offset="1" stop-color="#e6fdff" stop-opacity="1"/>
    </linearGradient>
    <linearGradient id="core" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="1"/>
    </linearGradient>
  </defs>
  <path d="M-165 0 Q -60 -18 0 -22 Q 26 -20 26 0 Q 26 20 0 22 Q -60 18 -165 0 Z" fill="url(#tail)"/>
  <path d="M-110 0 Q -40 -8 4 -10 Q 16 -9 16 0 Q 16 9 4 10 Q -40 8 -110 0 Z" fill="url(#core)"/>
  <circle cx="4" cy="0" r="13" fill="#ffffff" stroke="#7fe7ff" stroke-width="4"/>
`,
);

/** Cincin gelombang kejut saat proyektil mengenai target. */
const ring = art(
  'fx-ring',
  [-64, -64, 128, 128],
  `
  <circle cx="0" cy="0" r="52" fill="none" stroke="#7fe7ff" stroke-width="12" opacity="0.6"/>
  <circle cx="0" cy="0" r="52" fill="none" stroke="#ffffff" stroke-width="4"/>
`,
);

/** Bintang kuning untuk ledakan target (seperti referensi). */
const star = art(
  'fx-star',
  [-30, -30, 60, 60],
  `<path d="M0 -26 L7.6 -9.5 L25 -8 L12 4.5 L15.5 22 L0 13 L-15.5 22 L-12 4.5 L-25 -8 L-7.6 -9.5 Z" fill="#ffd23f" stroke="#2b1a0e" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M-5 -6 L-1 -14" stroke="#fff7c2" stroke-width="3.5" stroke-linecap="round"/>`,
);

/** Serpihan kayu papan target. */
const chip = art(
  'fx-chip',
  [-26, -18, 52, 36],
  `<path d="M-22 -8 L6 -14 L22 -4 L14 12 L-12 14 Z" fill="#d9a35f" stroke="#2b1a0e" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M-12 -2 L10 -6" stroke="#b07a3c" stroke-width="3" stroke-linecap="round"/>`,
);

export const FX_ART: ArtAsset[] = [muzzleFlash, glow, spark, bolt, ring, star, chip];
