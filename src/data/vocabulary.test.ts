import { describe, expect, it } from 'vitest';
import { CATEGORIES, VOCABULARY, wordsForLevel } from './vocabulary';
import { normalizeAnswer } from '../systems/AnswerValidator';

/** Pasangan ID yang SENGAJA berbagi jawaban bahasa Inggris yang sama
 * (mis. "fish" sebagai hewan vs sebagai makanan — lihat catatan kurikulum
 * di vocabulary.ts). ChoiceGenerator memastikan pasangan ini tidak pernah
 * muncul sebagai pilihan bersama. */
const ALLOWED_SHARED_ANSWER: ReadonlySet<string> = new Set(['fish_animal|fish_food']);

describe('database kurikulum 100 kosakata', () => {
  it('berisi TEPAT 100 kata', () => {
    expect(VOCABULARY.length).toBe(100);
  });

  it('TEPAT 10 level, masing-masing TEPAT 10 kosakata baru', () => {
    expect(CATEGORIES).toHaveLength(10);
    for (let lv = 1; lv <= 10; lv++) {
      const words = wordsForLevel(lv);
      expect(words, `level ${lv}`).toHaveLength(10);
      const categories = new Set(words.map((w) => w.category));
      expect(categories.size, `level ${lv} harus 1 kategori`).toBe(1);
    }
  });

  it('ID unik dan setiap kata lengkap', () => {
    const ids = new Set<string>();
    for (const w of VOCABULARY) {
      expect(ids.has(w.id), `ID ganda: ${w.id}`).toBe(false);
      ids.add(w.id);
      expect(w.indonesian.trim()).not.toBe('');
      expect(w.level).toBeGreaterThanOrEqual(1);
      expect(w.level).toBeLessThanOrEqual(10);
      expect(w.english).toBe(normalizeAnswer(w.english));
      expect(w.accepted[0]).toBe(w.english);
      expect([1, 2, 3]).toContain(w.difficulty);
    }
  });

  it('kata Indonesia tidak ganda (pemain tidak bingung)', () => {
    const seen = new Set<string>();
    for (const w of VOCABULARY) {
      const k = w.indonesian.toLowerCase();
      expect(seen.has(k), `ganda: ${w.indonesian}`).toBe(false);
      seen.add(k);
    }
  });

  it('setiap kata punya file ilustrasi', () => {
    const files = Object.keys(import.meta.glob('../art/items/*.svg'));
    for (const w of VOCABULARY) {
      expect(files, `${w.id} → ${w.icon}.svg`).toContain(`../art/items/${w.icon}.svg`);
    }
  });

  it('jawaban yang sama hanya dipakai dua kata bila memang disengaja (duplikat kurikulum)', () => {
    const owner = new Map<string, string>();
    for (const w of VOCABULARY) {
      for (const a of w.accepted) {
        const n = normalizeAnswer(a);
        const prev = owner.get(n);
        if (prev && prev !== w.id) {
          const pairKey = [prev, w.id].sort().join('|');
          expect(ALLOWED_SHARED_ANSWER.has(pairKey), `"${a}" dipakai ${prev} & ${w.id}`).toBe(true);
        }
        owner.set(n, w.id);
      }
    }
  });

  it('kata "fish" di Level 1 (hewan) dan Level 4 (makanan) punya ID & konteks berbeda', () => {
    const animal = VOCABULARY.find((w) => w.id === 'fish_animal')!;
    const food = VOCABULARY.find((w) => w.id === 'fish_food')!;
    expect(animal.category).toBe('animals');
    expect(food.category).toBe('food');
    expect(animal.indonesian).not.toBe(food.indonesian);
    expect(animal.english).toBe('fish');
    expect(food.english).toBe('fish');
  });
});
