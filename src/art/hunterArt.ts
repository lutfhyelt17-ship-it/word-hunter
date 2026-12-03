import { art, INK, OL, P, type ArtAsset } from './ArtAsset';

/**
 * Karakter katak pemburu.
 *
 * Semua bagian digambar dalam SATU sistem koordinat (kanvas 0..420 ×
 * 0..460) lalu dipotong per bagian. Karena itu bagian-bagian otomatis pas
 * saat disusun kembali, dan tiap bagian bisa digerakkan sendiri (animasi).
 *
 * Titik penting (satuan art):
 */
export const HUNTER_POINTS = {
  /** Titik tengah telapak kaki — titik acuan posisi karakter. */
  feet: { x: 170, y: 450 },
  /** Poros bahu: senjata & lengan berputar di sekitar titik ini saat membidik. */
  aimPivot: { x: 172, y: 288 },
  /** Ujung moncong senjata: proyektil keluar dari sini (Phase 4). */
  muzzle: { x: 406, y: 295 },
  /** Poros leher: kepala berputar/bergoyang di sekitar titik ini. */
  neck: { x: 176, y: 255 },
  /** Simpul syal: syal berkibar berputar di sekitar titik ini. */
  scarfKnot: { x: 148, y: 262 },
} as const;

const o = OL();

const scarfBack = art(
  'hunter-scarf',
  [28, 238, 130, 104],
  `
  <path d="M150 250 C118 252 82 248 40 270 C64 276 84 286 98 304 C104 288 122 276 150 272 Z" fill="${P.scarf}" ${o}/>
  <path d="M142 262 C112 280 86 300 64 330 C92 326 112 318 128 304 C130 292 138 280 150 270 Z" fill="${P.scarfDark}" ${o}/>
  <path d="M70 274 Q 96 278 118 268" fill="none" stroke="#ff6f5e" stroke-width="4" stroke-linecap="round"/>
`,
);

const legBack = art(
  'hunter-leg-back',
  [90, 332, 78, 118],
  `
  <path d="M132 340 L128 412 L158 412 L162 340 Z" fill="${P.frogDark}" ${o}/>
  <path d="M114 408 H162 V428 Q162 444 148 444 H104 Q96 444 96 436 Q96 408 114 408 Z" fill="#6b3f1d" ${o}/>
  <rect x="112" y="404" width="50" height="12" rx="4" fill="${P.leather}" ${o}/>
`,
);

const legFront = art(
  'hunter-leg-front',
  [166, 332, 96, 118],
  `
  <path d="M182 340 L184 412 L214 412 L216 340 Z" fill="${P.frog}" ${o}/>
  <path d="M176 408 H222 Q250 408 254 430 Q256 444 242 444 H180 Q172 444 172 436 V414 Q172 408 176 408 Z" fill="${P.leather}" ${o}/>
  <rect x="174" y="402" width="46" height="13" rx="4" fill="${P.leatherLight}" ${o}/>
  <path d="M222 418 Q 238 418 246 430" fill="none" stroke="#a8743f" stroke-width="4" stroke-linecap="round"/>
`,
);

const body = art(
  'hunter-body',
  [102, 242, 136, 132],
  `
  <path d="M118 268 C108 330 128 368 172 368 C216 368 236 330 226 268 C208 248 136 248 118 268 Z" fill="${P.frog}" ${o}/>
  <ellipse cx="176" cy="316" rx="32" ry="36" fill="${P.belly}"/>
  <path d="M118 268 C110 320 122 354 146 364 L150 300 L140 262 Z" fill="${P.khaki}" ${o}/>
  <path d="M226 268 C232 320 222 352 202 364 L200 300 L208 260 Z" fill="${P.khaki}" ${o}/>
  <rect x="205" y="298" width="18" height="16" rx="3" fill="${P.khakiDark}" ${OL(3)}/>
  <path d="M124 336 Q172 352 222 336 L220 352 Q172 368 126 352 Z" fill="${P.leather}" ${o}/>
  <rect x="164" y="340" width="20" height="16" rx="3" fill="#ffd23f" ${OL(3.5)}/>
  <rect x="110" y="334" width="30" height="30" rx="6" fill="${P.leatherLight}" ${o}/>
  <path d="M110 345 H140" stroke="${INK}" stroke-width="3.5"/>
  <circle cx="125" cy="351" r="3" fill="#ffd23f"/>
  <path d="M122 256 Q174 280 226 254 L224 272 Q174 296 124 272 Z" fill="${P.scarf}" ${o}/>
  <circle cx="134" cy="268" r="10" fill="${P.scarfDark}" ${o}/>
`,
);

const armBack = art(
  'hunter-arm-back',
  [184, 262, 154, 84],
  `
  <path d="M205 282 Q 258 322 314 324" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/>
  <path d="M205 282 Q 258 322 314 324" fill="none" stroke="${P.frogDark}" stroke-width="20" stroke-linecap="round"/>
  <circle cx="318" cy="326" r="14" fill="${P.frogDark}" ${o}/>
`,
);

const weapon = art(
  'hunter-weapon',
  [198, 250, 216, 114],
  `
  <path d="M206 286 H232 V314 H214 Q204 314 204 304 Z" fill="${P.orange}" ${o}/>
  <path d="M240 310 L262 310 L256 352 Q254 358 246 358 L236 358 Q230 358 232 350 Z" fill="${P.metal}" ${o}/>
  <path d="M262 316 Q274 334 256 340" fill="none" ${o}/>
  <rect x="306" y="308" width="20" height="30" rx="6" fill="${P.metal}" ${o}/>
  <rect x="226" y="276" width="130" height="38" rx="12" fill="${P.blue}" ${o}/>
  <rect x="236" y="282" width="108" height="8" rx="4" fill="${P.blueLight}"/>
  <path d="M300 302 H340" stroke="${P.orange}" stroke-width="6" stroke-linecap="round"/>
  <circle cx="244" cy="302" r="5" fill="${P.energy}" ${OL(2.5)}/>
  <rect x="258" y="257" width="62" height="22" rx="10" fill="${P.energy}" ${o}/>
  <rect x="266" y="261" width="30" height="6" rx="3" fill="${P.energyLight}"/>
  <path d="M276 279 V286 M302 279 V286" stroke="${INK}" stroke-width="4"/>
  <rect x="350" y="284" width="40" height="22" rx="6" fill="${P.metal}" ${o}/>
  <rect x="352" y="279" width="12" height="32" rx="4" fill="${P.orange}" ${o}/>
  <rect x="371" y="281" width="10" height="28" rx="4" fill="${P.orange}" ${o}/>
  <rect x="386" y="282" width="16" height="26" rx="6" fill="${P.blue}" ${o}/>
  <circle cx="402" cy="295" r="6" fill="${P.energy}" ${OL(2.5)}/>
`,
);

const armFront = art(
  'hunter-arm-front',
  [116, 258, 156, 82],
  `
  <path d="M140 284 Q 192 332 246 318" fill="none" stroke="${INK}" stroke-width="32" stroke-linecap="round"/>
  <path d="M140 284 Q 192 332 246 318" fill="none" stroke="${P.frog}" stroke-width="22" stroke-linecap="round"/>
  <ellipse cx="142" cy="282" rx="21" ry="19" fill="${P.khaki}" ${o}/>
  <circle cx="250" cy="317" r="16" fill="${P.frog}" ${o}/>
  <path d="M244 306 Q 258 302 262 312" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
`,
);

const head = art(
  'hunter-head',
  [76, 112, 202, 158],
  `
  <path d="M84 196 C80 146 122 120 176 120 C234 120 272 146 270 196 C268 244 228 264 176 264 C124 264 88 244 84 196 Z" fill="${P.frog}" ${o}/>
  <path d="M98 222 C118 248 150 256 176 256 C206 256 238 248 256 222 C238 238 208 246 176 246 C144 246 114 238 98 222 Z" fill="${P.frogDark}"/>
  <ellipse cx="118" cy="168" rx="20" ry="9" fill="${P.frogLight}" transform="rotate(-25 118 168)"/>
  <ellipse cx="112" cy="216" rx="15" ry="8" fill="${P.blush}" opacity="0.75"/>
  <ellipse cx="244" cy="212" rx="15" ry="8" fill="${P.blush}" opacity="0.75"/>
  <circle cx="204" cy="203" r="2.6" fill="${INK}"/>
  <circle cx="216" cy="202" r="2.6" fill="${INK}"/>
`,
);

/** Mata kiri (140,172 r30) & kanan (214,168 r32). */
const EYES_WHITE = `
  <circle cx="140" cy="172" r="30" fill="${P.white}" ${o}/>
  <circle cx="214" cy="168" r="32" fill="${P.white}" ${o}/>
`;

const eyesOpen = art(
  'hunter-eyes-open',
  [104, 132, 148, 76],
  `${EYES_WHITE}
  <circle cx="151" cy="175" r="15" fill="${INK}"/>
  <circle cx="227" cy="171" r="16" fill="${INK}"/>
  <circle cx="156" cy="168" r="5" fill="${P.white}"/>
  <circle cx="232" cy="163" r="5.5" fill="${P.white}"/>
  <circle cx="146" cy="181" r="2.2" fill="${P.white}"/>
  <circle cx="222" cy="178" r="2.4" fill="${P.white}"/>
`,
);

const eyesHappy = art(
  'hunter-eyes-happy',
  [104, 132, 148, 76],
  `
  <path d="M116 180 Q 140 150 164 180" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
  <path d="M188 176 Q 214 144 240 176" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
`,
);

const eyesSad = art(
  'hunter-eyes-sad',
  [104, 132, 148, 76],
  `
  <defs>
    <clipPath id="le"><circle cx="140" cy="172" r="28"/></clipPath>
    <clipPath id="re"><circle cx="214" cy="168" r="30"/></clipPath>
  </defs>
  ${EYES_WHITE}
  <circle cx="146" cy="184" r="13" fill="${INK}"/>
  <circle cx="220" cy="181" r="14" fill="${INK}"/>
  <circle cx="150" cy="179" r="4" fill="${P.white}"/>
  <circle cx="224" cy="176" r="4.5" fill="${P.white}"/>
  <path d="M100 172 L180 152 L180 120 L100 120 Z" fill="${P.frog}" clip-path="url(#le)"/>
  <path d="M174 148 L254 168 L254 110 L174 110 Z" fill="${P.frog}" clip-path="url(#re)"/>
  <path d="M112 169 L168 155" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
  <path d="M186 151 L242 165" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
  <circle cx="140" cy="172" r="30" fill="none" ${o}/>
  <circle cx="214" cy="168" r="32" fill="none" ${o}/>
`,
);

const eyesBlink = art(
  'hunter-eyes-blink',
  [104, 132, 148, 76],
  `
  <path d="M112 174 Q 140 186 168 174" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
  <path d="M184 170 Q 214 184 244 170" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
`,
);

const mouthBox: [number, number, number, number] = [140, 206, 98, 60];

const mouthSmile = art(
  'hunter-mouth-smile',
  mouthBox,
  `<path d="M156 222 Q 190 248 222 218" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`,
);

const mouthOpen = art(
  'hunter-mouth-open',
  mouthBox,
  `
  <path d="M152 218 Q 188 262 226 214 Q 188 232 152 218 Z" fill="#8a1f2b" ${o}/>
  <path d="M170 236 Q 190 252 208 234 Q 190 241 170 236 Z" fill="#ff7a8a"/>
`,
);

const mouthSad = art(
  'hunter-mouth-sad',
  mouthBox,
  `<path d="M162 238 Q 190 220 218 234" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`,
);

const hat = art(
  'hunter-hat',
  [48, 38, 264, 122],
  `
  <g transform="rotate(-6 180 110)">
    <ellipse cx="180" cy="130" rx="124" ry="20" fill="${P.hatDark}" ${o}/>
    <path d="M110 130 C106 84 136 56 180 56 C224 56 254 84 250 130 Q 180 142 110 130 Z" fill="${P.hat}" ${o}/>
    <path d="M150 66 Q 180 82 212 66" fill="none" stroke="${P.hatDark}" stroke-width="5" stroke-linecap="round"/>
    <path d="M112 110 Q 180 122 250 110 L250 126 Q 180 138 112 126 Z" fill="${P.leather}" ${o}/>
    <rect x="172" y="92" width="16" height="7" fill="${P.metalLight}" ${OL(3)}/>
    <circle cx="158" cy="96" r="17" fill="${P.metalLight}" ${o}/>
    <circle cx="158" cy="96" r="10" fill="#7fd3ff"/>
    <circle cx="202" cy="94" r="17" fill="${P.metalLight}" ${o}/>
    <circle cx="202" cy="94" r="10" fill="#7fd3ff"/>
    <ellipse cx="154" cy="92" rx="4" ry="3" fill="${P.white}"/>
    <ellipse cx="198" cy="90" rx="4" ry="3" fill="${P.white}"/>
    <path d="M90 136 Q 180 150 270 134" fill="none" stroke="#e8cc95" stroke-width="4" stroke-linecap="round"/>
  </g>
`,
);

export const HUNTER_ART: ArtAsset[] = [
  scarfBack,
  legBack,
  legFront,
  body,
  armBack,
  weapon,
  armFront,
  head,
  eyesOpen,
  eyesHappy,
  eyesSad,
  eyesBlink,
  mouthSmile,
  mouthOpen,
  mouthSad,
  hat,
];
