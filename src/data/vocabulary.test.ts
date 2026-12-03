import { describe, expect, it } from 'vitest';
import { CATEGORIES, VOCABULARY } from './vocabulary';
import { normalizeAnswer } from '../systems/AnswerValidator';

describe('database kosakata', () => {
  it('berisi minimal 60 kata', () => {
    expect(VOCABULARY.length).toBeGreaterThanOrEqual(60);
  });

  it('semua 10 kategori terisi minimal 6 kata', () => {
    expect(CATEGORIES).toHaveLength(10);
    for (const c of CATEGORIES) {
      expect(VOCABULARY.filter((w) => w.category === c).length, c).toBeGreaterThanOrEqual(6);
    }
  });

  it('ID unik dan setiap kata lengkap', () => {
    const ids = new Set<string>();
    for (const w of VOCABULARY) {
      expect(ids.has(w.id), `ID ganda: ${w.id}`).toBe(false);
      ids.add(w.id);
      expect(w.indonesian.trim()).not.toBe('');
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

  it('variasi jawaban tidak dipakai bersama oleh dua kata', () => {
    const owner = new Map<string, string>();
    for (const w of VOCABULARY) {
      for (const a of w.accepted) {
        const n = normalizeAnswer(a);
        expect(owner.get(n) ?? w.id, `"${a}" dipakai ${owner.get(n)} & ${w.id}`).toBe(w.id);
        owner.set(n, w.id);
      }
    }
  });
});
