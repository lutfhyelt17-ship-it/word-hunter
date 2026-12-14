import { art, INK, OL, type ArtAsset } from './ArtAsset';

/**
 * HERO BARU (gaya "faceless"): anak muslim chibi, WAJAH POLOS — digambar
 * mengikuti gambar referensi desain:
 *  - peci putih bermotif (agak miring), rambut cokelat berponi,
 *  - baju koko putih panjang, celana abu muda, sepatu bot petualang,
 *  - syal krem berumbai yang berkibar, tas punggung + gulungan matras hijau,
 *  - sabuk kulit dengan kantong, sarung tangan tanpa jari,
 *  - senjata futuristik perak dengan teropong biru & garis energi menyala.
 *
 * Cara menggambar: semua bentuk ditulis dalam koordinat "sketsa"
 * (skala gambar referensi), lalu diubah ke satuan art game dengan
 * transform yang sama (S, TX, TY). Kotak potong juga diubah lewat `B()`.
 *
 * Kunci bagian (key) & urutannya SAMA dengan katak di hunterArt.ts,
 * sehingga Hunter.ts & HunterAnimator tetap bekerja. Titik poros
 * (bahu, moncong, leher, simpul syal) ada di HUNTER_KID_POINTS.
 *
 * Wajah polos: tidak ada mata/hidung/mulut. Perasaan ditunjukkan lewat
 * gerak tubuh + isyarat kecil: pipi merah (senang), tetes keringat (sedih).
 */

/** Sketsa → satuan art. */
const S = 0.8;
const TX = 12;
const TY = 44;
const pt = (x: number, y: number) => ({ x: +(x * S + TX).toFixed(1), y: +(y * S + TY).toFixed(1) });
const B = (x: number, y: number, w: number, h: number): [number, number, number, number] => [
  Math.floor(x * S + TX),
  Math.floor(y * S + TY),
  Math.ceil(w * S),
  Math.ceil(h * S),
];
const G = (svg: string) => `<g transform="translate(${TX} ${TY}) scale(${S})">${svg}</g>`;

/** Titik penting hero (satuan art) — pengganti HUNTER_POINTS untuk gaya faceless. */
export const HUNTER_KID_POINTS = {
  feet: { x: 170, y: 450 },
  aimPivot: pt(215, 268),
  muzzle: pt(482, 252),
  neck: pt(220, 218),
  scarfKnot: pt(196, 240),
} as const;

const K = {
  skin: '#fdd8b5',
  skinShade: '#f0b58f',
  earIn: '#f29a86',
  hair: '#7a4527',
  hairDark: '#53301a',
  hairLight: '#b07444',
  white: '#fbfaff',
  whiteShade: '#dcd8ea',
  whiteDeep: '#bdb7d2',
  pattern: '#b4abcb',
  scarf: '#f7e5b6',
  scarfShade: '#e3c68c',
  scarfStripe: '#cfa463',
  pants: '#e0dcec',
  pantsShade: '#bdb7d0',
  boot: '#43405e',
  bootDark: '#2f2d45',
  bootLight: '#67658c',
  tongue: '#c99a62',
  sole: '#f3f1f8',
  glove: '#2e3047',
  cuff: '#f6c33b',
  pack: '#6b4123',
  packDark: '#4d2d16',
  leather: '#8a5528',
  pouch: '#b57a34',
  pouchLight: '#d39b4b',
  gold: '#f2b632',
  roll: '#86a33c',
  rollLight: '#a9c456',
  rollDark: '#5b7422',
  gun: '#d3d8e2',
  gunLight: '#f2f4f8',
  gunDark: '#4a4f66',
  gunDeep: '#30334a',
  scope: '#3d74e0',
  scopeLight: '#8fc3ff',
  glow: '#45d6ff',
  glowLight: '#e2fbff',
} as const;

const o = OL(6);
const o5 = OL(5);
const o4 = OL(4);

/** Garis zigzag mengikuti titik-titik (motif peci & syal). */
function zigzag(points: [number, number][], amp: number): string {
  const out: string[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (let k = 0; k < 3; k++) {
      const t = k / 3;
      const s = (i * 3 + k) % 2 === 0 ? amp : -amp;
      out.push(`${(x1 + dx * t + nx * s).toFixed(1)} ${(y1 + dy * t + ny * s).toFixed(1)}`);
    }
  }
  const [lx, ly] = points[points.length - 1];
  out.push(`${lx} ${ly}`);
  return `M${out.join(' L')}`;
}

// ───────────────────────── syal (berkibar, paling belakang) ─────────────────────────

const scarfBack = art(
  'hunter-scarf',
  B(4, 222, 206, 196),
  G(`
  <g stroke="${INK}" stroke-width="12" stroke-linecap="round">
    <path d="M24 342 L10 360 M36 354 L22 372 M48 364 L36 384 M60 374 L50 394 M72 382 L64 402 M84 388 L78 408"/>
  </g>
  <g stroke="${K.scarf}" stroke-width="6" stroke-linecap="round">
    <path d="M24 342 L10 360 M36 354 L22 372 M48 364 L36 384 M60 374 L50 394 M72 382 L64 402 M84 388 L78 408"/>
  </g>
  <path d="M200 232 C170 236 142 248 118 270 C92 294 56 314 18 334 L92 394 C118 366 140 340 158 318 C174 298 190 280 206 266 Z" fill="${K.scarf}" ${o}/>
  <path d="M206 266 C190 280 174 298 158 318 C140 340 118 366 92 394 L80 384 C104 356 128 328 146 304 C160 286 178 270 196 258 Z" fill="${K.scarfShade}"/>
  <path d="M30 336 L86 382" stroke="${K.scarfStripe}" stroke-width="5" stroke-linecap="round"/>
  <path d="${zigzag([[40, 334], [60, 350], [80, 366]], 7)}" fill="none" stroke="${K.scarfStripe}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M120 284 C140 270 160 258 186 248" fill="none" stroke="${K.scarfShade}" stroke-width="5" stroke-linecap="round"/>
  <path d="M200 232 C170 236 142 248 118 270 C92 294 56 314 18 334 L92 394 C118 366 140 340 158 318 C174 298 190 280 206 266 Z" fill="none" ${o}/>
`),
);

// ───────────────────────── kaki ─────────────────────────

/** Kaki belakang: celana + sepatu bot menghadap kiri. */
const legBack = art(
  'hunter-leg-back',
  B(104, 398, 104, 114),
  G(`
  <path d="M184 400 L232 410 L198 466 L146 460 Z" fill="${K.pantsShade}" ${o}/>
  <path d="M146 456 H200 V488 Q200 508 182 508 H124 Q108 508 110 494 Q114 478 146 476 Z" fill="${K.boot}" ${o}/>
  <path d="M152 462 H194 V474 H152 Z" fill="${K.bootLight}"/>
  <path d="M146 470 Q 136 474 130 482" fill="none" stroke="${K.tongue}" stroke-width="6" stroke-linecap="round"/>
  <path d="M112 500 H198" stroke="${K.sole}" stroke-width="8" stroke-linecap="round"/>
  <path d="M146 456 H200 V488 Q200 508 182 508 H124 Q108 508 110 494 Q114 478 146 476 Z" fill="none" ${o}/>
`),
);

/** Kaki depan: melangkah ke depan, sepatu bot menghadap kanan. */
const legFront = art(
  'hunter-leg-front',
  B(254, 398, 144, 114),
  G(`
  <path d="M258 402 L318 400 L350 456 L298 468 Z" fill="${K.pants}" ${o}/>
  <path d="M280 420 Q 306 428 330 418" fill="none" stroke="${K.pantsShade}" stroke-width="5" stroke-linecap="round"/>
  <path d="M296 454 H342 Q376 458 386 486 Q390 508 372 508 H306 Q292 508 292 494 Z" fill="${K.boot}" ${o}/>
  <path d="M300 462 H342 V474 H300 Z" fill="${K.bootLight}"/>
  <path d="M344 468 L358 478 M354 464 L366 476" stroke="${K.tongue}" stroke-width="5" stroke-linecap="round"/>
  <path d="M296 500 H384" stroke="${K.sole}" stroke-width="8" stroke-linecap="round"/>
  <path d="M296 454 H342 Q376 458 386 486 Q390 508 372 508 H306 Q292 508 292 494 Z" fill="none" ${o}/>
`),
);

// ───────────────────────── badan ─────────────────────────

/** Badan: matras & tas punggung (belakang), baju koko, sabuk, kantong, kerah syal. */
const body = art(
  'hunter-body',
  B(74, 196, 284, 238),
  G(`
  <rect x="104" y="206" width="84" height="52" rx="22" fill="${K.roll}" ${o}/>
  <path d="M120 214 H180" stroke="${K.rollLight}" stroke-width="6" stroke-linecap="round"/>
  <path d="M130 208 V256 M160 208 V256" stroke="${K.packDark}" stroke-width="9"/>
  <ellipse cx="106" cy="232" rx="24" ry="27" fill="${K.rollDark}" ${o}/>
  <ellipse cx="106" cy="232" rx="15" ry="17" fill="none" stroke="${K.roll}" stroke-width="5"/>
  <ellipse cx="106" cy="232" rx="5" ry="6" fill="${K.roll}"/>

  <path d="M116 252 H178 V376 Q178 392 162 392 H132 Q116 392 116 376 Z" fill="${K.pack}" ${o}/>
  <path d="M116 296 H178" stroke="${K.packDark}" stroke-width="6"/>
  <path d="M116 288 H178" stroke="${INK}" stroke-width="4"/>

  <path d="M200 236 C170 240 146 252 126 270 C114 282 104 292 94 302 L134 334 C148 318 162 302 178 288 C190 278 200 270 210 264 Z" fill="${K.scarf}"/>
  <path d="M210 264 C190 278 170 296 150 318 L140 328 L128 318 C146 298 166 280 190 262 Z" fill="${K.scarfShade}"/>
  <path d="M200 236 C170 240 146 252 126 270 C114 282 104 292 94 302 M134 334 C148 318 162 302 178 288 C190 278 200 270 210 264" fill="none" ${o}/>
  <path d="M120 284 C140 270 160 258 186 248" fill="none" stroke="${K.scarfShade}" stroke-width="5" stroke-linecap="round"/>
  <rect x="206" y="200" width="34" height="34" rx="10" fill="${K.skinShade}" ${o4}/>

  <path d="M178 246 C204 236 270 238 300 254 C312 288 318 326 322 354 C328 378 340 398 350 414 C300 428 190 430 130 420 C140 398 150 374 158 350 C166 318 168 278 178 246 Z" fill="${K.white}" ${o}/>
  <path d="M178 246 C170 280 168 320 160 352 C152 378 142 400 132 418 C150 420 166 421 180 421 C182 380 186 320 196 262 Z" fill="${K.whiteShade}"/>
  <path d="M300 254 C310 290 316 330 320 356 C326 378 336 396 346 410 C336 404 326 390 318 372 C312 340 306 300 296 262 Z" fill="${K.whiteShade}"/>
  <path d="M244 372 Q 250 398 244 420 M300 374 Q 312 396 320 416" fill="none" stroke="${K.whiteDeep}" stroke-width="4" stroke-linecap="round"/>
  <path d="M178 246 C204 236 270 238 300 254 C312 288 318 326 322 354 C328 378 340 398 350 414 C300 428 190 430 130 420 C140 398 150 374 158 350 C166 318 168 278 178 246 Z" fill="none" ${o}/>

  <path d="M184 256 L178 330" stroke="${K.packDark}" stroke-width="12" stroke-linecap="round"/>
  <path d="M184 256 L178 330" stroke="${K.leather}" stroke-width="6" stroke-linecap="round"/>

  <path d="M158 344 C210 354 270 354 326 342 L328 364 C270 376 210 376 154 366 Z" fill="${K.leather}" ${o5}/>
  <rect x="270" y="346" width="32" height="22" rx="4" fill="${K.gold}" ${o4}/>
  <rect x="278" y="352" width="16" height="10" rx="2" fill="${K.leather}"/>
  <rect x="146" y="320" width="44" height="48" rx="7" fill="${K.pouch}" ${o5}/>
  <path d="M146 336 H190 V328 Q190 320 182 320 H154 Q146 320 146 328 Z" fill="${K.pouchLight}" ${o4}/>
  <circle cx="168" cy="338" r="4" fill="${K.gold}" ${OL(2.5)}/>
  <rect x="220" y="354" width="40" height="38" rx="7" fill="${K.pouch}" ${o5}/>
  <path d="M220 370 H260 V362 Q260 354 252 354 H228 Q220 354 220 362 Z" fill="${K.pouchLight}" ${o4}/>
  <circle cx="240" cy="372" r="4" fill="${K.gold}" ${OL(2.5)}/>

  <path d="M160 236 C190 220 252 220 302 236 C312 246 308 260 296 266 C252 252 204 254 172 268 C156 262 152 246 160 236 Z" fill="${K.scarf}" ${o}/>
  <path d="M176 256 C210 246 254 246 290 256" fill="none" stroke="${K.scarfShade}" stroke-width="6" stroke-linecap="round"/>
  <path d="M250 228 C268 232 284 238 296 246" fill="none" stroke="#fff6dc" stroke-width="5" stroke-linecap="round"/>
`),
);

// ───────────────────────── lengan & senjata (ikut membidik) ─────────────────────────

/** Lengan jauh: sebagian besar tertutup senjata. */
const armBack = art(
  'hunter-arm-back',
  B(250, 250, 130, 70),
  G(`
  <path d="M266 270 Q 316 302 366 300" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/>
  <path d="M266 270 Q 316 302 366 300" fill="none" stroke="${K.whiteShade}" stroke-width="20" stroke-linecap="round"/>
`),
);

/** Senjata futuristik perak; moncong menyala di (482,252) sketsa. */
const weapon = art(
  'hunter-weapon',
  B(290, 186, 204, 146),
  G(`
  <path d="M300 234 H334 V278 H314 Q298 278 298 262 Z" fill="${K.gunDark}" ${o}/>
  <path d="M346 272 H376 L368 320 Q366 328 356 328 H346 Q336 328 338 318 Z" fill="${K.gunDeep}" ${o}/>
  <path d="M374 286 Q 392 300 376 310" fill="none" ${o4}/>
  <rect x="388" y="270" width="24" height="26" rx="6" fill="${K.gunDark}" ${o5}/>

  <path d="M326 224 H444 Q456 224 456 238 V264 Q456 278 444 278 H328 Q316 278 316 266 V236 Q316 224 326 224 Z" fill="${K.gun}" ${o}/>
  <path d="M326 232 H446" stroke="${K.gunLight}" stroke-width="7" stroke-linecap="round"/>
  <path d="M322 270 H450" stroke="${K.gunDark}" stroke-width="9" stroke-linecap="round"/>
  <rect x="334" y="250" width="54" height="11" rx="5.5" fill="${K.glow}" ${OL(3)}/>
  <rect x="340" y="253.5" width="42" height="4" rx="2" fill="${K.glowLight}"/>

  <path d="M444 228 H470 Q486 228 486 252 Q486 276 470 276 H444 Z" fill="${K.gunLight}" ${o}/>
  <path d="M446 266 H472" stroke="${K.gun}" stroke-width="7" stroke-linecap="round"/>
  <path d="M448 228 V276" stroke="${INK}" stroke-width="4"/>
  <ellipse cx="478" cy="252" rx="10" ry="21" fill="${K.gunDeep}" ${o4}/>
  <ellipse cx="480" cy="252" rx="6" ry="13" fill="${K.glow}"/>
  <ellipse cx="481" cy="252" rx="2.5" ry="6" fill="${K.glowLight}"/>

  <path d="M352 210 H396 V226 H352 Z" fill="${K.gunDark}" ${o4}/>
  <path d="M342 192 H408 Q420 192 420 206 Q420 218 408 218 H342 Q332 218 332 206 Q332 192 342 192 Z" fill="${K.scope}" ${o5}/>
  <path d="M342 192 H360 V218 H342 Q332 218 332 206 Q332 192 342 192 Z" fill="${K.gunDark}" ${o4}/>
  <path d="M366 199 H404" stroke="${K.scopeLight}" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="418" cy="205" rx="5" ry="11" fill="${K.scopeLight}" ${OL(3.5)}/>
`),
);

/** Lengan dekat (sarung tangan di gagang) + tangan jauh menahan laras depan. */
const armFront = art(
  'hunter-arm-front',
  B(184, 236, 230, 100),
  G(`
  <path d="M212 266 Q 250 300 292 298" fill="none" stroke="${INK}" stroke-width="44" stroke-linecap="round"/>
  <path d="M212 266 Q 250 300 292 298" fill="none" stroke="${K.white}" stroke-width="32" stroke-linecap="round"/>
  <path d="M222 288 Q 252 308 288 310" fill="none" stroke="${K.whiteShade}" stroke-width="9" stroke-linecap="round"/>
  <path d="M232 276 Q 246 284 252 278" fill="none" stroke="${K.whiteDeep}" stroke-width="4" stroke-linecap="round"/>
  <rect x="286" y="278" width="20" height="40" rx="7" fill="${K.cuff}" ${o5}/>
  <path d="M302 276 H330 Q346 276 346 294 Q346 318 328 318 H306 Q300 318 300 310 V284 Q300 276 308 276 Z" fill="${K.glove}" ${o5}/>
  <path d="M306 286 H334" stroke="#4b4e6c" stroke-width="4" stroke-linecap="round"/>
  <path d="M326 300 Q 344 296 350 306 Q 352 318 338 320 H326 Z" fill="${K.skin}" ${o4}/>
  <path d="M336 306 L346 306 M334 313 L344 313" stroke="${K.skinShade}" stroke-width="3" stroke-linecap="round"/>

  <path d="M376 288 Q 396 282 404 294 Q 410 310 396 316 H380 Q 370 314 370 302 Z" fill="${K.skin}" ${o5}/>
  <path d="M384 296 H400 M384 304 H402" stroke="${K.skinShade}" stroke-width="3" stroke-linecap="round"/>
  <rect x="362" y="286" width="16" height="28" rx="6" fill="${K.glove}" ${o4}/>
`),
);

// ───────────────────────── kepala (wajah polos) ─────────────────────────

/** Kepala chibi besar menghadap ke kanan: rambut, telinga, wajah POLOS. */
const head = art(
  'hunter-head',
  B(88, 54, 270, 182),
  G(`
  <path d="M110 112 C98 150 98 186 112 206 C122 198 130 196 138 196 C138 208 144 218 156 224 C166 212 178 208 196 210 L300 150 L330 96 Z" fill="${K.hair}" ${o}/>
  <path d="M118 150 Q 112 170 118 190" fill="none" stroke="${K.hairLight}" stroke-width="5" stroke-linecap="round"/>

  <path d="M196 104 C246 100 306 104 320 126 C330 148 328 184 310 206 C294 224 264 230 238 226 C214 222 196 214 190 196 C186 170 188 130 196 104 Z" fill="${K.skin}" ${o}/>
  <path d="M206 214 C232 226 270 228 296 214 C282 230 240 234 206 214 Z" fill="${K.skinShade}" opacity="0.7"/>

  <path d="M156 120 C150 140 150 164 158 182 L196 186 L200 116 Z" fill="${K.hair}"/>
  <ellipse cx="176" cy="184" rx="22" ry="23" fill="${K.skin}" ${o5}/>
  <path d="M170 174 Q 186 182 172 196" fill="none" stroke="${K.earIn}" stroke-width="5" stroke-linecap="round"/>

  <path d="M188 98 C184 128 184 150 192 172 C202 160 208 144 212 128 C218 142 226 152 238 158 C236 144 240 130 246 120 C254 134 266 144 280 148 C278 136 280 124 286 116 C294 132 306 142 320 146 C320 156 326 164 334 168 C340 152 342 130 336 110 C346 98 352 84 352 70 C342 78 330 80 318 78 L196 96 Z" fill="${K.hair}" ${o}/>
  <path d="M214 112 Q 226 120 232 136 M252 108 Q 266 116 274 132 M296 100 Q 310 110 316 128" fill="none" stroke="${K.hairLight}" stroke-width="5" stroke-linecap="round"/>
  <path d="M196 120 Q 198 140 196 156" fill="none" stroke="${K.hairDark}" stroke-width="4" stroke-linecap="round"/>
`),
);

const eyesBox = B(280, 104, 50, 60);
const eyesOpen = art('hunter-eyes-open', eyesBox, '');
const eyesBlink = art('hunter-eyes-blink', eyesBox, '');
const eyesHappy = art('hunter-eyes-happy', eyesBox, '');
/** Sedih: setetes keringat di pelipis kanan. */
const eyesSad = art(
  'hunter-eyes-sad',
  eyesBox,
  G(`
  <path d="M306 112 C294 132 292 146 306 152 C320 146 318 132 306 112 Z" fill="#9fe0ff" ${OL(4)}/>
  <ellipse cx="302" cy="138" rx="3" ry="6" fill="#fff" opacity="0.9"/>
`),
);

const mouthBox = B(206, 176, 120, 40);
const mouthSmile = art('hunter-mouth-smile', mouthBox, '');
const mouthSad = art('hunter-mouth-sad', mouthBox, '');
/** Senang / berteriak: pipi merah jambu di wajah polos. */
const mouthOpen = art(
  'hunter-mouth-open',
  mouthBox,
  G(`
  <ellipse cx="232" cy="196" rx="17" ry="10" fill="#ff8a9b" opacity="0.75"/>
  <ellipse cx="300" cy="192" rx="14" ry="10" fill="#ff8a9b" opacity="0.75"/>
`),
);

/** Peci putih bermotif, sedikit miring ke belakang. */
const peci = art(
  'hunter-hat',
  B(86, 2, 252, 160),
  G(`
  <path d="M108 154 C96 130 94 100 106 76 C124 40 166 14 214 10 C262 8 304 24 320 50 C328 64 330 76 326 88 C300 90 270 96 240 106 C200 118 150 136 108 154 Z" fill="${K.white}" ${o}/>
  <path d="M126 60 C150 34 186 20 226 18" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round"/>
  <path d="M300 34 C316 50 322 66 322 82" fill="none" stroke="${K.whiteShade}" stroke-width="8" stroke-linecap="round"/>
  <path d="M108 154 C150 136 200 118 240 106 C270 96 300 90 326 88 L324 54 C306 48 280 48 252 52 C200 62 140 86 98 112 C98 128 102 142 108 154 Z" fill="${K.whiteShade}" ${o5}/>
  <path d="${zigzag([[104, 132], [142, 114], [182, 98], [222, 84], [262, 74], [296, 69], [322, 70]], 8)}" fill="none" stroke="${K.white}" stroke-width="4" stroke-linejoin="round"/>
  <path d="${zigzag([[104, 132], [142, 114], [182, 98], [222, 84], [262, 74], [296, 69], [322, 70]], 8)}" fill="none" stroke="${K.pattern}" stroke-width="2" stroke-linejoin="round" transform="translate(0 2)"/>
  <path d="M108 154 C96 130 94 100 106 76 C124 40 166 14 214 10 C262 8 304 24 320 50 C328 64 330 76 326 88 C300 90 270 96 240 106 C200 118 150 136 108 154 Z" fill="none" ${o}/>
`),
);

export const HUNTER_KID_ART: ArtAsset[] = [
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
  peci,
];
