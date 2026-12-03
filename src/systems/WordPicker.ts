import type { Category, Difficulty, VocabEntry } from '../data/vocabulary';
import { type Rng, shuffle } from '../core/random';

export interface PickerFilter {
  categories?: readonly Category[];
  maxDifficulty?: Difficulty;
  minDifficulty?: Difficulty;
}

export function filterWords(words: readonly VocabEntry[], f: PickerFilter = {}): VocabEntry[] {
  return words.filter(
    (w) =>
      (!f.categories || f.categories.includes(w.category)) &&
      w.difficulty <= (f.maxDifficulty ?? 3) &&
      w.difficulty >= (f.minDifficulty ?? 1),
  );
}

/**
 * Memilih kata berikutnya dengan sistem "kantong kocok":
 * semua kata dikocok lalu diambil satu per satu, jadi tiap kata muncul
 * sekali dulu sebelum ada yang diulang, dan kata yang sama tidak pernah
 * muncul dua kali berturut-turut.
 * Kata yang pernah dijawab salah dimasukkan lagi lebih cepat agar
 * pemain berlatih kata yang sulit baginya.
 */
export class WordPicker {
  private readonly pool: VocabEntry[];
  private readonly rng: Rng;
  private bag: VocabEntry[] = [];
  private last: VocabEntry | null = null;
  private review = new Set<string>();

  constructor(pool: readonly VocabEntry[], rng: Rng = Math.random) {
    if (pool.length === 0) throw new Error('WordPicker: daftar kata kosong');
    this.pool = [...pool];
    this.rng = rng;
  }

  get size(): number {
    return this.pool.length;
  }

  next(): VocabEntry {
    if (this.bag.length === 0) this.refill();
    let word = this.bag.pop()!;
    if (this.last && word.id === this.last.id && this.pool.length > 1) {
      // Tukar dengan kata lain agar tidak berulang langsung.
      if (this.bag.length === 0) this.refill(word.id);
      const other = this.bag.pop()!;
      this.bag.unshift(word);
      word = other;
    }
    this.last = word;
    return word;
  }

  /** Tandai kata yang dijawab salah: akan muncul lagi beberapa giliran lagi. */
  markMissed(word: VocabEntry): void {
    this.review.add(word.id);
    if (this.pool.length < 4) return;
    const pos = Math.max(0, this.bag.length - (2 + Math.floor(this.rng() * 3)));
    if (!this.bag.slice(pos).some((w) => w.id === word.id)) this.bag.splice(pos, 0, word);
  }

  private refill(avoidLastId?: string): void {
    let bag = shuffle(this.pool, this.rng);
    const avoid = avoidLastId ?? this.last?.id;
    // Kata terakhir jangan berada di urutan pertama kantong baru.
    if (avoid && bag.length > 1 && bag[bag.length - 1].id === avoid) {
      bag = [bag[bag.length - 1], ...bag.slice(0, -1)];
    }
    this.bag = bag;
  }
}
