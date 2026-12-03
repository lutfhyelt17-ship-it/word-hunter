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

export const FX_ART: ArtAsset[] = [muzzleFlash, glow, spark];
