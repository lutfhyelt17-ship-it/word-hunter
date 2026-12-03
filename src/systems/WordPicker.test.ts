import { describe, expect, it } from 'vitest';
import { seededRng } from '../core/random';
import { VOCABULARY } from '../data/vocabulary';
import { filterWords, WordPicker } from './WordPicker';

describe('WordPicker', () => {
  it('tidak pernah mengulang kata berturut-turut', () => {
    const p = new WordPicker(VOCABULARY.slice(0, 5), seededRng(1));
    let prev = '';
    for (let i = 0; i < 500; i++) {
      const w = p.next();
      expect(w.id).not.toBe(prev);
      prev = w.id;
    }
  });

  it('semua kata muncul sekali sebelum ada yang diulang', () => {
    const pool = VOCABULARY.slice(0, 20);
    const p = new WordPicker(pool, seededRng(7));
    const ids = new Set(Array.from({ length: 20 }, () => p.next().id));
    expect(ids.size).toBe(20);
  });

  it('kata yang salah muncul lagi dalam beberapa giliran', () => {
    const p = new WordPicker(VOCABULARY, seededRng(3));
    const w = p.next();
    p.markMissed(w);
    const upcoming = Array.from({ length: 6 }, () => p.next().id);
    expect(upcoming).toContain(w.id);
  });

  it('bekerja dengan 1 kata', () => {
    const p = new WordPicker(VOCABULARY.slice(0, 1), seededRng(1));
    expect(p.next().id).toBe(p.next().id);
  });

  it('filter kategori & kesulitan', () => {
    const words = filterWords(VOCABULARY, { categories: ['animals'], maxDifficulty: 1 });
    expect(words.length).toBeGreaterThan(0);
    expect(words.every((w) => w.category === 'animals' && w.difficulty === 1)).toBe(true);
  });
});
