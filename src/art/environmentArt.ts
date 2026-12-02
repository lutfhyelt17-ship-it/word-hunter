import { art, INK, OL, seeded, type ArtAsset } from './ArtAsset';

/**
 * Lingkungan hutan: latar jauh, pohon tepi, semak, batu, jamur, rumput,
 * tanah, dan dedaunan depan. Latar jauh sengaja berwarna lebih pucat agar
 * karakter & target (yang bergaris tepi tebal) tetap paling menonjol.
 */
export const BG_FAR = { width: 1600, height: 900, horizon: 760 } as const;

function circles(
  rand: () => number,
  count: number,
  x0: number,
  x1: number,
  y: number,
  yJitter: number,
  rMin: number,
  rMax: number,
  fill: string,
  extra = '',
): string {
  let out = '';
  for (let i = 0; i < count; i++) {
    const cx = x0 + ((x1 - x0) * (i + rand() * 0.6)) / count;
    const cy = y + rand() * yJitter;
    const r = rMin + rand() * (rMax - rMin);
    out += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" ${extra}/>`;
  }
  return out;
}

function bgFar(): ArtAsset {
  const r = seeded(7);
  const cliffTops =
    circles(r, 6, 570, 770, 290, 14, 22, 34, '#5aa856') + circles(r, 6, 830, 1040, 292, 14, 22, 34, '#5aa856');
  const farTrees = circles(r, 26, -40, 1640, 610, 50, 50, 80, '#6fae7a');
  const midTrees = circles(r, 22, -40, 1640, 670, 40, 55, 85, '#4c9a52');
  const nearTrees = circles(r, 18, -40, 1640, 715, 30, 50, 75, '#3a8a44');
  const streaks = [774, 788, 800, 812, 826]
    .map(
      (x, i) =>
        `<path d="M${x} ${290 + i * 9} V700" stroke="#ffffff" stroke-width="${i % 2 ? 3 : 5}" stroke-dasharray="${40 + i * 7} ${18 + i * 4}" opacity="0.75"/>`,
    )
    .join('');
  return art(
    'bg-far',
    [0, 0, BG_FAR.width, BG_FAR.height],
    `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6cc4ef"/>
      <stop offset="0.55" stop-color="#b9e6f4"/>
      <stop offset="1" stop-color="#e5f6c4"/>
    </linearGradient>
    <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#fffbe0" stop-opacity="1"/>
      <stop offset="0.35" stop-color="#fff3b0" stop-opacity="0.6"/>
      <stop offset="1" stop-color="#fff3b0" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fall" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#a6dcf2"/>
      <stop offset="0.5" stop-color="#f2fbff"/>
      <stop offset="1" stop-color="#9ad3ec"/>
    </linearGradient>
    <linearGradient id="cliff" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8fa89a"/>
      <stop offset="1" stop-color="#6e8b7c"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#sky)"/>
  <circle cx="1320" cy="80" r="360" fill="url(#sun)"/>
  <g fill="#fffbe0" opacity="0.16">
    <path d="M1320 80 L640 900 L820 900 Z"/>
    <path d="M1320 80 L1000 900 L1120 900 Z"/>
    <path d="M1320 80 L1300 900 L1420 900 Z"/>
  </g>
  <path d="M0 470 L90 400 L190 430 L300 330 L420 390 L520 340 L620 400 V900 H0 Z" fill="#a3cfb8"/>
  <path d="M980 400 L1100 320 L1220 370 L1330 300 L1450 360 L1600 330 V900 H980 Z" fill="#a3cfb8"/>
  <path d="M560 760 L578 330 Q 598 290 650 286 L764 282 L770 760 Z" fill="url(#cliff)" stroke="#5f7a68" stroke-width="5"/>
  <path d="M830 760 L836 282 L960 288 Q 1010 294 1030 342 L1050 760 Z" fill="url(#cliff)" stroke="#5f7a68" stroke-width="5"/>
  <path d="M600 420 Q 650 410 700 430 M590 540 Q 660 525 740 545 M870 400 Q 930 390 990 410 M880 520 Q 960 505 1030 530" fill="none" stroke="#5f7a68" stroke-width="4" stroke-linecap="round" opacity="0.7"/>
  ${cliffTops}
  <rect x="764" y="284" width="72" height="420" fill="url(#fall)"/>
  ${streaks}
  <ellipse cx="800" cy="700" rx="130" ry="26" fill="#c9eef9"/>
  <g fill="#ffffff">
    <circle cx="745" cy="694" r="14"/><circle cx="770" cy="686" r="18"/><circle cx="800" cy="690" r="20"/>
    <circle cx="830" cy="686" r="18"/><circle cx="856" cy="695" r="13"/>
  </g>
  ${farTrees}
  ${midTrees}
  ${nearTrees}
  <path d="M0 735 Q 400 705 800 735 T 1600 730 V900 H0 Z" fill="#4aa63f"/>
  <rect x="0" y="770" width="1600" height="130" fill="#3f8f2e"/>
`,
    'bg',
  );
}

function tree(): ArtAsset {
  const r = seeded(21);
  const dark = circles(r, 9, -30, 420, 170, 120, 70, 110, '#2f7a3c', OL(6));
  const mid = circles(r, 8, 0, 390, 150, 110, 55, 85, '#3f9a4a');
  const light = circles(r, 7, 20, 360, 120, 90, 25, 45, '#6cc83a', 'opacity="0.85"');
  return art(
    'env-tree',
    [-110, 30, 610, 880],
    `
  <path d="M140 900 C158 700 132 500 168 300 L236 300 C252 500 240 700 268 900 Z" fill="#6b4423" ${OL(6)}/>
  <path d="M176 360 Q 170 500 184 640 M216 420 Q 226 560 214 700 M196 760 Q 190 820 200 880" fill="none" stroke="#4e2f16" stroke-width="5" stroke-linecap="round"/>
  <path d="M160 320 C120 420 190 480 150 580 C120 650 170 700 150 780" fill="none" stroke="#3f9a2a" stroke-width="7" stroke-linecap="round"/>
  <g fill="#6cc83a" ${OL(3)}>
    <ellipse cx="135" cy="440" rx="16" ry="9" transform="rotate(-30 135 440)"/>
    <ellipse cx="172" cy="520" rx="16" ry="9" transform="rotate(30 172 520)"/>
    <ellipse cx="132" cy="620" rx="16" ry="9" transform="rotate(-30 132 620)"/>
    <ellipse cx="162" cy="720" rx="16" ry="9" transform="rotate(30 162 720)"/>
  </g>
  ${dark}
  ${mid}
  ${light}
`,
    'bg',
  );
}

function bush(): ArtAsset {
  const flowers = [
    [70, 92, '#ff8fa0'],
    [150, 70, '#ffd23f'],
    [222, 98, '#ff8fa0'],
    [118, 118, '#ffffff'],
  ]
    .map(
      ([x, y, c]) =>
        `<g transform="translate(${x} ${y})">` +
        [0, 72, 144, 216, 288]
          .map((a) => `<ellipse cx="0" cy="-7" rx="4.5" ry="7" fill="${c}" transform="rotate(${a})"/>`)
          .join('') +
        `<circle r="3.5" fill="#ff8a1f"/></g>`,
    )
    .join('');
  return art(
    'env-bush',
    [0, 10, 310, 160],
    `
  <g fill="#3f9a4a" ${OL(5)}>
    <circle cx="62" cy="118" r="52"/><circle cx="134" cy="88" r="66"/>
    <circle cx="212" cy="98" r="60"/><circle cx="266" cy="130" r="38"/>
  </g>
  <rect x="0" y="150" width="310" height="20" fill="#3f9a4a"/>
  <g fill="#6cc83a" opacity="0.9">
    <circle cx="48" cy="100" r="18"/><circle cx="120" cy="62" r="22"/><circle cx="200" cy="72" r="20"/>
  </g>
  ${flowers}
`,
    'bg',
  );
}

const rock = art(
  'env-rock',
  [4, 18, 216, 120],
  `
  <path d="M20 132 C8 90 40 40 100 30 C160 22 206 60 210 132 Z" fill="#8c96a0" ${OL(5)}/>
  <path d="M140 40 C190 62 204 100 205 128 L152 128 C170 100 164 70 140 40 Z" fill="#6f7882"/>
  <ellipse cx="72" cy="70" rx="20" ry="9" fill="#b6bec6" transform="rotate(-20 72 70)"/>
  <path d="M48 50 C70 32 110 24 142 34 C120 46 80 50 48 50 Z" fill="#6cc83a" ${OL(3)}/>
`,
  'bg',
);

const mushroom = art(
  'env-mushroom',
  [0, 6, 190, 146],
  `
  <path d="M136 98 C134 118 133 134 135 146 H160 C162 134 161 118 158 98 Z" fill="#fff1d6" ${OL(4)}/>
  <path d="M112 102 C112 74 130 56 148 56 C168 56 186 74 186 102 Q 148 110 112 102 Z" fill="#ff8a1f" ${OL(4)}/>
  <circle cx="134" cy="80" r="5" fill="#fff4dc"/><circle cx="160" cy="72" r="4" fill="#fff4dc"/>
  <path d="M55 80 C50 110 48 135 52 146 H88 C92 135 90 110 85 80 Z" fill="#fff1d6" ${OL(5)}/>
  <path d="M10 85 C10 40 40 12 70 12 C100 12 130 40 130 85 Q 70 98 10 85 Z" fill="#e8402a" ${OL(5)}/>
  <g fill="#fff4dc"><circle cx="44" cy="50" r="10"/><circle cx="82" cy="36" r="8"/><circle cx="104" cy="64" r="9"/><circle cx="62" cy="72" r="6"/></g>
`,
  'bg',
);

function grass(): ArtAsset {
  const r = seeded(5);
  let blades = '';
  for (let i = 0; i < 11; i++) {
    const x = 20 + i * 16 + r() * 8;
    const h = 60 + r() * 70;
    const lean = (r() - 0.5) * 60;
    const c = i % 3 === 0 ? '#3f9a2a' : i % 3 === 1 ? '#6cc83a' : '#4fa82e';
    blades += `<path d="M${x - 9} 150 Q ${x + lean * 0.3} ${150 - h * 0.6} ${x + lean} ${150 - h} Q ${x + lean * 0.2 + 4} ${150 - h * 0.5} ${x + 9} 150 Z" fill="${c}" ${OL(3.5)}/>`;
  }
  return art('env-grass', [0, 10, 220, 150], blades, 'bg');
}

function groundTile(): ArtAsset {
  // Tepi atas bergerigi yang bisa diulang (titik awal = titik akhir).
  const r = seeded(11);
  let edge = 'M0 30';
  for (let x = 10; x <= 400; x += 10) {
    const y = x % 20 === 0 ? 30 : 12 + r() * 10;
    edge += ` L${x} ${x === 400 ? 30 : y.toFixed(1)}`;
  }
  edge += ' V120 H0 Z';
  let specks = '';
  for (let i = 0; i < 14; i++) {
    specks += `<ellipse cx="${(r() * 380 + 10).toFixed(1)}" cy="${(50 + r() * 60).toFixed(1)}" rx="${(6 + r() * 8).toFixed(1)}" ry="3" fill="#3a8a2c" opacity="0.8"/>`;
  }
  return art(
    'env-ground',
    [0, 0, 400, 120],
    `
  <rect x="0" y="34" width="400" height="86" fill="#3f8f2e"/>
  <path d="${edge}" fill="#5cb83a"/>
  <path d="M0 40 H400" stroke="#4aa63f" stroke-width="8"/>
  ${specks}
`,
    'bg',
  );
}

const leavesCorner = art(
  'env-leaves',
  [-20, -20, 440, 320],
  `
  <path d="M0 0 C60 40 80 120 70 220" fill="none" stroke="#2f7a3c" stroke-width="8" stroke-linecap="round"/>
  <path d="M120 0 C130 60 160 110 150 170" fill="none" stroke="#2f7a3c" stroke-width="6" stroke-linecap="round"/>
  <g ${OL(5)}>
    <path d="M-10 -10 C80 10 150 60 170 120 C110 120 40 80 -10 30 Z" fill="#3f9a4a"/>
    <path d="M-10 40 C40 70 70 140 60 220 C20 190 -10 130 -10 90 Z" fill="#2f7a3c"/>
    <path d="M150 -10 C230 0 300 30 340 80 C270 90 200 60 150 20 Z" fill="#4fa82e"/>
    <path d="M60 220 C80 240 90 270 80 300 C60 280 52 250 60 220 Z" fill="#6cc83a"/>
    <path d="M150 170 C176 180 190 210 186 236 C164 224 150 200 150 170 Z" fill="#6cc83a"/>
  </g>
  <path d="M0 10 C60 30 120 70 160 116 M160 8 C220 22 280 46 330 78" fill="none" stroke="${INK}" stroke-width="2.5" opacity="0.5"/>
`,
  'bg',
);

export const ENVIRONMENT_ART: ArtAsset[] = [
  bgFar(),
  tree(),
  bush(),
  rock,
  mushroom,
  grass(),
  groundTile(),
  leavesCorner,
];
