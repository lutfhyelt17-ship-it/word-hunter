import { type Rng, shuffle } from '../core/random';
import { CONFUSABLE_GROUPS, type VocabEntry } from '../data/vocabulary';
import { normalizeAnswer } from './AnswerValidator';

export const CHOICE_COUNT = 4;

/** Dua kata "bertabrakan" bila jawabannya sama/mirip sehingga membingungkan. */
export function conflicts(a: VocabEntry, b: VocabEntry): boolean {
  if (a.id === b.id) return true;
  const A = new Set(a.accepted.map(normalizeAnswer));
  if (b.accepted.some((x) => A.has(normalizeAnswer(x)))) return true;
  if (normalizeAnswer(a.indonesian) === normalizeAnswer(b.indonesian)) return true;
  const ea = normalizeAnswer(a.english);
  const eb = normalizeAnswer(b.english);
  return CONFUSABLE_GROUPS.some((g) => g.includes(ea) && g.includes(eb));
}

/**
 * Membuat 4 pilihan jawaban: 1 benar + 3 pengecoh.
 * Urutan prioritas pengecoh:
 *   1. kata dari kategori yang sama di daftar level saat ini,
 *   2. kata dari kategori yang sama di seluruh database,
 *   3. kata dengan tingkat kesulitan yang mirip,
 *   4. kata apa pun (cadangan).
 * Pengecoh tidak boleh dobel dan tidak boleh "bertabrakan" dengan jawaban.
 */
export function makeChoices(
  correct: VocabEntry,
  levelPool: readonly VocabEntry[],
  allWords: readonly VocabEntry[],
  rng: Rng,
): VocabEntry[] {
  const picked: VocabEntry[] = [correct];
  const ok = (w: VocabEntry) => picked.every((p) => !conflicts(p, w));
  const tiers: VocabEntry[][] = [
    levelPool.filter((w) => w.category === correct.category),
    allWords.filter((w) => w.category === correct.category),
    allWords.filter((w) => Math.abs(w.difficulty - correct.difficulty) <= 1),
    [...allWords],
  ];
  for (const tier of tiers) {
    for (const w of shuffle(tier, rng)) {
      if (picked.length >= CHOICE_COUNT) break;
      if (ok(w)) picked.push(w);
    }
  }
  return shuffle(picked, rng);
}

/**
 * Mengacak posisi jawaban benar agar tidak berada di posisi yang sama
 * lebih dari 2 kali berturut-turut.
 */
export class ChoiceDealer {
  private readonly rng: Rng;
  private lastPos: number[] = [];

  constructor(rng: Rng) {
    this.rng = rng;
  }

  deal(correct: VocabEntry, levelPool: readonly VocabEntry[], allWords: readonly VocabEntry[]): VocabEntry[] {
    let choices = makeChoices(correct, levelPool, allWords, this.rng);
    const pos = () => choices.findIndex((c) => c.id === correct.id);
    const [a, b] = this.lastPos;
    if (a !== undefined && a === b && pos() === a && choices.length > 1) {
      const other = (a + 1 + Math.floor(this.rng() * (choices.length - 1))) % choices.length;
      choices = [...choices];
      [choices[a], choices[other]] = [choices[other], choices[a]];
    }
    this.lastPos = [pos(), a].filter((x): x is number => x !== undefined).slice(0, 2);
    return choices;
  }
}
