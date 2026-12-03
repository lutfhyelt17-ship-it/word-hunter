import { art, INK, OL, type ArtAsset } from './ArtAsset';

/**
 * Papan target kayu. Koordinat 0..360 × 0..430, titik acuan di tengah
 * bawah tiang (180, 425).
 */
export const TARGET_POINTS = {
  base: { x: 180, y: 425 },
  /** Tengah area gambar kosakata & ukuran maksimal gambar. */
  itemCenter: { x: 180, y: 141 },
  itemSize: 172,
  /** Tengah papan nama (kata bahasa Indonesia). */
  labelCenter: { x: 180, y: 296 },
  labelMaxWidth: 230,
  /** Radius area kena (lingkaran di sekitar gambar kosakata). */
  hitRadius: 72,
  /** Titik pusat retakan pada art 'target-cracks'. */
  crackOrigin: { x: 100, y: 141 },
  /** Area bingkai dalam — sudut-sudut bracket bidikan. */
  frame: { x: 48, y: 38, w: 264, h: 206 },
} as const;

const o = OL();

const board = art(
  'target-board',
  [8, 8, 344, 424],
  `
  <rect x="92" y="250" width="26" height="176" rx="4" fill="#7a4a22" ${o}/>
  <rect x="242" y="250" width="26" height="176" rx="4" fill="#7a4a22" ${o}/>
  <path d="M98 270 V410 M248 270 V410" stroke="#5a3517" stroke-width="3"/>
  <rect x="16" y="16" width="328" height="270" rx="18" fill="#d9a35f" ${o}/>
  <path d="M22 106 H338 M22 196 H338" stroke="#b07a3c" stroke-width="4"/>
  <path d="M40 70 Q 70 60 100 72 M250 160 Q 280 150 320 162 M60 240 Q 90 232 120 242" fill="none" stroke="#c08a4a" stroke-width="3" stroke-linecap="round"/>
  <rect x="48" y="38" width="264" height="206" rx="12" fill="#f6dcaa" stroke="#b07a3c" stroke-width="5"/>
  <rect x="58" y="48" width="244" height="40" rx="10" fill="#fbe9c6" opacity="0.7"/>
  <circle cx="32" cy="32" r="5" fill="#7a5a3a"/>
  <circle cx="328" cy="32" r="5" fill="#7a5a3a"/>
  <circle cx="32" cy="270" r="5" fill="#7a5a3a"/>
  <circle cx="328" cy="270" r="5" fill="#7a5a3a"/>
  <path d="M54 262 L306 254 L310 332 L50 338 Z" fill="#e9c489" ${o}/>
  <path d="M60 272 L300 265" stroke="#f6dcaa" stroke-width="4" stroke-linecap="round"/>
  <circle cx="66" cy="296" r="4.5" fill="#7a5a3a"/>
  <circle cx="294" cy="292" r="4.5" fill="#7a5a3a"/>
`,
);

/** Satu sudut bracket bidikan (dipakai 4×, diputar). */
const bracket = art(
  'target-bracket',
  [0, 0, 64, 64],
  `
  <path d="M10 54 V18 Q10 10 18 10 H54" fill="none" stroke="#2f8cff" stroke-width="16" stroke-linecap="round" opacity="0.45"/>
  <path d="M10 54 V18 Q10 10 18 10 H54" fill="none" stroke="#7fe7ff" stroke-width="9" stroke-linecap="round"/>
  <path d="M10 54 V18 Q10 10 18 10 H54" fill="none" stroke="#e6fdff" stroke-width="3" stroke-linecap="round"/>
`,
);

/** Ilustrasi kosakata contoh: Apel. (Ilustrasi lain menyusul di Phase 5.) */
const apple = art(
  'item-apple',
  [16, 6, 168, 188],
  `
  <path d="M100 60 C100 44 104 30 112 18" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>
  <path d="M100 60 C100 44 104 30 112 18" fill="none" stroke="#6b3f1d" stroke-width="7" stroke-linecap="round"/>
  <path d="M100 58 C80 40 34 44 28 92 C22 140 58 186 86 184 C94 184 96 178 100 178 C104 178 106 184 114 184 C142 186 178 140 172 92 C166 44 120 40 100 58 Z" fill="#e8402a" ${o}/>
  <path d="M150 66 C174 96 168 150 126 180 C152 150 160 110 150 66 Z" fill="#b5241b"/>
  <ellipse cx="60" cy="92" rx="11" ry="22" fill="#ff9b8a" transform="rotate(20 60 92)"/>
  <circle cx="74" cy="66" r="5" fill="#ffd0c6"/>
  <path d="M108 34 C124 12 160 12 172 26 C156 46 124 48 108 34 Z" fill="#6cc83a" ${o}/>
  <path d="M114 33 Q 140 26 164 26" fill="none" stroke="#3f9a2a" stroke-width="3" stroke-linecap="round"/>
`,
);

/** Retakan di papan saat terkena tembakan (koordinat sama dengan papan). */
const cracks = art(
  'target-cracks',
  [8, 8, 344, 330],
  `
  <g fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M100 141 L70 110 L52 116 M70 110 L60 70 L36 56"/>
    <path d="M100 141 L66 168 L40 160 M66 168 L58 214 L30 236"/>
    <path d="M100 141 L130 92 L120 40"/>
    <path d="M100 141 L140 200 L132 250 M140 200 L176 222"/>
    <path d="M100 141 L180 134 L232 150 L270 118 M232 150 L300 190 L332 182"/>
  </g>
  <g fill="none" stroke="#fff4dc" stroke-width="2" stroke-linecap="round" opacity="0.8">
    <path d="M102 137 L74 108"/><path d="M104 139 L134 92"/><path d="M104 143 L180 137"/>
  </g>
`,
);

export const TARGET_ART: ArtAsset[] = [board, bracket, apple, cracks];
