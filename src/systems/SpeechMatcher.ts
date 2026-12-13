import type { VocabEntry } from '../data/vocabulary';
import { normalizeAnswer } from './AnswerValidator';

/**
 * Memeriksa apakah hasil pengenalan suara (SpeechRecognition) cocok dengan
 * kata yang diminta.
 *
 * Suara anak kecil sering dikenali kurang tepat, jadi pencocokannya SENGAJA
 * lebih longgar daripada mengetik:
 *  - semua alternatif hasil dari browser ikut diperiksa,
 *  - kalimat seperti "it is a cat" tetap benar kalau mengandung "cat",
 *  - bentuk jamak (cats) & kata senada (homofon: "I" untuk "eye") diterima,
 *  - salah dengar satu huruf diterima untuk kata ≥ 4 huruf ("elefant"),
 *  - TAPI jika yang terdengar adalah KATA LAIN di kurikulum (mis. "house"
 *    untuk "horse"), itu tetap salah.
 */

/** Kata senada yang sering dikenali browser untuk kata tertentu. */
const HEARD_AS: Record<string, string[]> = {
  eye: ['i', 'aye', 'ay'],
  ear: ['year', 'here', 'ere'],
  hair: ['hare', 'air', 'her', 'hear'],
  nose: ['knows', 'no', 'nos'],
  leg: ['lag', 'leg'],
  arm: ['am', 'arm'],
  bed: ['bad', 'bad'],
  pen: ['pan', 'ben'],
  sun: ['son', 'some'],
  bird: ['bud', 'bert', 'third'],
  fish: ['fresh', 'fist'],
  rice: ['rise', 'rides'],
  water: ['wada', 'wata', 'water'],
  mouth: ['mouse', 'mouf'],
  boy: ['boi', 'buoy'],
  girl: ['girls', 'gal'],
  door: ['dor', 'dore'],
  car: ['cart', 'kar'],
  bus: ['boss', 'buss'],
  egg: ['eggs', 'ag'],
  head: ['had', 'hed'],
  foot: ['food', 'fut'],
  hand: ['hen', 'and'],
  moon: ['mon', 'moom'],
  ship: ['sheep', 'chip'],
  chair: ['share', 'cheer', 'chair'],
  sofa: ['sofer', 'so far'],
  fan: ['van', 'fen'],
  lamp: ['lump', 'lamb'],
  clock: ['block', 'cloc'],
  bag: ['back', 'beg'],
  book: ['boot', 'buk'],
  mango: ['mangle', 'mengo'],
  chili: ['chilly', 'chilli', 'chile', 'chili'],
  corn: ['con', 'korn'],
  tomato: ['tomahto', 'tamato'],
  bicycle: ['bike', 'bycicle'],
  television: ['tv', 't v'],
  refrigerator: ['fridge', 'refridgerator'],
};

/** Jarak edit Levenshtein (jumlah penambahan/penghapusan/penggantian huruf). */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length]!;
}

/** Batas salah-dengar yang masih diterima, menurut panjang kata. */
export function allowedDistance(len: number): number {
  if (len <= 3) return 0;
  if (len <= 7) return 1;
  return 2;
}

/** Rapikan ucapan: huruf kecil, tanpa tanda baca. */
export function cleanSpoken(text: string): string {
  return normalizeAnswer(text)
    .replace(/[^a-z' ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export type MatchKind = 'exact' | 'phrase' | 'plural' | 'homophone' | 'close';

export interface MatchResult {
  correct: boolean;
  kind: MatchKind | null;
  /** Hasil dengar yang menyebabkan kecocokan (atau yang terbaik jika salah). */
  heard: string;
}

/**
 * @param others semua kata bahasa Inggris lain di kurikulum (untuk menolak
 *               "salah dengar" yang ternyata kata lain yang valid).
 */
export function matchSpoken(entry: VocabEntry, heard: readonly string[], others: ReadonlySet<string> = new Set()): MatchResult {
  const targets = entry.accepted.map(cleanSpoken).filter(Boolean);
  const own = new Set(targets);
  const homophones = (HEARD_AS[entry.english] ?? []).map(cleanSpoken);
  let best = '';

  for (const raw of heard) {
    const said = cleanSpoken(raw);
    if (!said) continue;
    if (!best) best = said;
    const tokens = said.split(' ');
    const padded = ` ${said} `;

    for (const t of targets) {
      if (said === t) return { correct: true, kind: 'exact', heard: said };
      if (padded.includes(` ${t} `)) return { correct: true, kind: 'phrase', heard: said };
      if (tokens.some((k) => k === `${t}s` || k === `${t}es`)) return { correct: true, kind: 'plural', heard: said };
    }
    if (homophones.length && (homophones.includes(said) || tokens.some((k) => homophones.includes(k)))) {
      return { correct: true, kind: 'homophone', heard: said };
    }
    // Salah dengar: bandingkan seluruh ucapan & tiap kata dengan jawaban.
    const pieces = tokens.length > 1 ? [said, ...tokens] : tokens;
    for (const piece of pieces) {
      if (own.has(piece) || (others.has(piece) && !own.has(piece))) continue;
      for (const t of targets) {
        if (piece.length < 3) continue;
        if (editDistance(piece, t) <= allowedDistance(t.length)) return { correct: true, kind: 'close', heard: piece };
      }
    }
  }
  return { correct: false, kind: null, heard: best };
}
