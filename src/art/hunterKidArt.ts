import { art, INK, OL, P, type ArtAsset } from './ArtAsset';
import { HUNTER_ART } from './hunterArt';

/**
 * Pemburu versi BARU: anak kecil bersorban, memegang senjata, WAJAH POLOS
 * (faceless — tanpa mata, hidung, dan mulut).
 *
 * Susunan bagian & kotak gambarnya SAMA PERSIS dengan hunterArt.ts (katak),
 * sehingga Hunter.ts dan HunterAnimator tidak perlu diubah dan karakter
 * katak lama tetap tersimpan utuh (gaya "classic").
 *
 * Karena wajahnya polos, perasaan ditunjukkan lewat gerak tubuh (kepala
 * menunduk / mengangguk) dan isyarat kecil di luar wajah:
 *  - senang / berteriak → pipi merah jambu,
 *  - sedih              → setetes keringat di dahi.
 */
const K = {
  skin: '#c88a58',
  skinDark: '#a56b3f',
  skinLight: '#e3ab78',
  shirt: '#2fa59d',
  shirtDark: '#23847d',
  shirtLight: '#7fd9cf',
  vest: '#f1dfae',
  vestDark: '#cdb479',
  pants: '#3d4d80',
  pantsDark: '#2d3a63',
  turban: '#e0592a',
  turbanDark: '#b8401c',
  turbanLight: '#ff8a55',
  gold: '#ffd23f',
  gem: '#52c8ff',
} as const;

const o = OL();
const old = (key: string): ArtAsset => {
  const a = HUNTER_ART.find((x) => x.key === key);
  if (!a) throw new Error(`bagian ${key} tidak ada`);
  return a;
};

const scarfBack = art(
  'hunter-scarf',
  [28, 238, 130, 104],
  `
  <path d="M150 250 C118 252 82 248 40 270 C64 276 84 286 98 304 C104 288 122 276 150 272 Z" fill="${K.turban}" ${o}/>
  <path d="M142 262 C112 280 86 300 64 330 C92 326 112 318 128 304 C130 292 138 280 150 270 Z" fill="${K.turbanDark}" ${o}/>
  <path d="M70 274 Q 96 278 118 268" fill="none" stroke="${K.turbanLight}" stroke-width="4" stroke-linecap="round"/>
`,
);

const legBack = art(
  'hunter-leg-back',
  [90, 332, 78, 118],
  `
  <path d="M132 340 L128 412 L158 412 L162 340 Z" fill="${K.pantsDark}" ${o}/>
  <path d="M114 408 H162 V428 Q162 444 148 444 H104 Q96 444 96 436 Q96 408 114 408 Z" fill="#6b3f1d" ${o}/>
  <rect x="112" y="404" width="50" height="12" rx="4" fill="${P.leather}" ${o}/>
`,
);

const legFront = art(
  'hunter-leg-front',
  [166, 332, 96, 118],
  `
  <path d="M182 340 L184 412 L214 412 L216 340 Z" fill="${K.pants}" ${o}/>
  <path d="M176 408 H222 Q250 408 254 430 Q256 444 242 444 H180 Q172 444 172 436 V414 Q172 408 176 408 Z" fill="${P.leather}" ${o}/>
  <rect x="174" y="402" width="46" height="13" rx="4" fill="${P.leatherLight}" ${o}/>
  <path d="M222 418 Q 238 418 246 430" fill="none" stroke="#a8743f" stroke-width="4" stroke-linecap="round"/>
`,
);

const body = art(
  'hunter-body',
  [102, 242, 136, 132],
  `
  <path d="M118 268 C108 330 128 368 172 368 C216 368 236 330 226 268 C208 248 136 248 118 268 Z" fill="${K.shirt}" ${o}/>
  <path d="M142 258 L172 330 L204 256 L226 268 C236 330 216 368 172 368 C128 368 108 330 118 268 Z" fill="${K.shirtDark}" opacity="0.28"/>
  <path d="M118 268 C110 320 122 354 146 364 L150 300 L140 262 Z" fill="${K.vest}" ${o}/>
  <path d="M226 268 C232 320 222 352 202 364 L200 300 L208 260 Z" fill="${K.vest}" ${o}/>
  <circle cx="172" cy="300" r="3.4" fill="${K.vestDark}"/>
  <circle cx="172" cy="318" r="3.4" fill="${K.vestDark}"/>
  <rect x="205" y="298" width="18" height="16" rx="3" fill="${K.vestDark}" ${OL(3)}/>
  <path d="M124 336 Q172 352 222 336 L220 352 Q172 368 126 352 Z" fill="${P.leather}" ${o}/>
  <rect x="164" y="340" width="20" height="16" rx="3" fill="${K.gold}" ${OL(3.5)}/>
  <rect x="110" y="334" width="30" height="30" rx="6" fill="${P.leatherLight}" ${o}/>
  <path d="M110 345 H140" stroke="${INK}" stroke-width="3.5"/>
  <circle cx="125" cy="351" r="3" fill="${K.gold}"/>
  <path d="M122 256 Q174 280 226 254 L224 272 Q174 296 124 272 Z" fill="${K.turban}" ${o}/>
  <circle cx="134" cy="268" r="10" fill="${K.turbanDark}" ${o}/>
`,
);

const armBack = art(
  'hunter-arm-back',
  [184, 262, 154, 84],
  `
  <path d="M205 282 Q 258 322 314 324" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/>
  <path d="M205 282 Q 258 322 314 324" fill="none" stroke="${K.shirtDark}" stroke-width="20" stroke-linecap="round"/>
  <circle cx="318" cy="326" r="14" fill="${K.skinDark}" ${o}/>
`,
);

const armFront = art(
  'hunter-arm-front',
  [116, 258, 156, 82],
  `
  <path d="M140 284 Q 192 332 246 318" fill="none" stroke="${INK}" stroke-width="32" stroke-linecap="round"/>
  <path d="M140 284 Q 192 332 246 318" fill="none" stroke="${K.shirt}" stroke-width="22" stroke-linecap="round"/>
  <ellipse cx="142" cy="282" rx="21" ry="19" fill="${K.vest}" ${o}/>
  <circle cx="250" cy="317" r="16" fill="${K.skin}" ${o}/>
  <path d="M244 306 Q 258 302 262 312" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
`,
);

/** Kepala polos: bulat telur, satu telinga di sisi belakang, tanpa wajah. */
const head = art(
  'hunter-head',
  [76, 112, 202, 158],
  `
  <ellipse cx="106" cy="204" rx="15" ry="19" fill="${K.skinDark}" ${o}/>
  <path d="M108 190 C106 142 138 124 178 124 C220 124 250 146 248 196 C246 240 214 266 178 266 C142 266 110 240 108 190 Z" fill="${K.skin}" ${o}/>
  <path d="M122 236 C140 256 160 262 178 262 C200 262 222 254 238 232 C224 246 202 252 178 252 C156 252 136 248 122 236 Z" fill="${K.skinDark}" opacity="0.55"/>
  <ellipse cx="146" cy="176" rx="18" ry="8" fill="${K.skinLight}" opacity="0.7" transform="rotate(-20 146 176)"/>
`,
);

const eyesOpen = art('hunter-eyes-open', [104, 132, 148, 76], '');
const eyesBlink = art('hunter-eyes-blink', [104, 132, 148, 76], '');
const eyesHappy = art('hunter-eyes-happy', [104, 132, 148, 76], '');
/** Sedih: setetes keringat di dahi (tidak menggambar wajah). */
const eyesSad = art(
  'hunter-eyes-sad',
  [104, 132, 148, 76],
  `
  <path d="M226 166 C216 182 214 192 226 196 C238 192 236 182 226 166 Z" fill="#9fe0ff" ${OL(3.5)}/>
  <ellipse cx="222" cy="186" rx="3.2" ry="5" fill="#fff" opacity="0.85"/>
`,
);

const mouthBox: [number, number, number, number] = [140, 206, 98, 60];
const mouthSmile = art('hunter-mouth-smile', mouthBox, '');
const mouthSad = art('hunter-mouth-sad', mouthBox, '');
/** Senang / berteriak: pipi merah jambu. */
const mouthOpen = art(
  'hunter-mouth-open',
  mouthBox,
  `
  <ellipse cx="156" cy="226" rx="15" ry="8" fill="#ff7f93" opacity="0.8"/>
  <ellipse cx="226" cy="222" rx="15" ry="8" fill="#ff7f93" opacity="0.8"/>
`,
);

/** Sorban: lilitan kain berlapis + bros emas bergem di depan. */
const turban = art(
  'hunter-hat',
  [48, 38, 264, 122],
  `
  <g transform="rotate(-4 178 110)">
    <path d="M98 150 C92 96 128 62 178 62 C230 62 264 98 258 152 Q 178 172 98 150 Z" fill="${K.turban}" ${o}/>
    <path d="M104 122 C130 96 176 90 254 118" fill="none" stroke="${K.turbanDark}" stroke-width="6" stroke-linecap="round"/>
    <path d="M100 136 C140 108 196 102 258 132" fill="none" stroke="${K.turbanLight}" stroke-width="5" stroke-linecap="round" opacity="0.9"/>
    <path d="M112 100 C146 82 190 78 238 96" fill="none" stroke="${K.turbanDark}" stroke-width="5" stroke-linecap="round"/>
    <path d="M96 146 Q 178 168 260 148 L258 164 Q 178 184 98 164 Z" fill="${K.turbanDark}" ${o}/>
    <path d="M134 78 Q 178 66 220 80" fill="none" stroke="${K.turbanLight}" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
    <circle cx="214" cy="128" r="16" fill="${K.gold}" ${o}/>
    <circle cx="214" cy="128" r="9" fill="${K.gem}" ${OL(2.5)}/>
    <ellipse cx="210" cy="124" rx="3.4" ry="2.6" fill="#fff"/>
    <path d="M178 62 C176 48 190 40 202 46 C196 52 194 58 196 66 Z" fill="${K.turbanDark}" ${o}/>
  </g>
`,
);

export const HUNTER_KID_ART: ArtAsset[] = [
  scarfBack,
  legBack,
  legFront,
  body,
  armBack,
  old('hunter-weapon'),
  armFront,
  head,
  eyesOpen,
  eyesHappy,
  eyesSad,
  eyesBlink,
  mouthSmile,
  mouthOpen,
  mouthSad,
  turban,
];
