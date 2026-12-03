import { describe, expect, it } from 'vitest';
import { seededRng } from '../core/random';
import { getEntry, VOCABULARY } from '../data/vocabulary';
import { conflicts, makeChoices } from './ChoiceGenerator';

describe('ChoiceGenerator', () => {
  it('pengecoh diutamakan dari kategori yang sama', () => {
    const apple = getEntry('apple')!;
    const rng = seededRng(9);
    for (let i = 0; i < 50; i++) {
      const c = makeChoices(apple, VOCABULARY, VOCABULARY, rng);
      expect(c.every((w) => w.category === 'fruits')).toBe(true);
    }
  });

  it('tidak pernah ada pasangan yang membingungkan', () => {
    const rng = seededRng(4);
    for (const w of VOCABULARY) {
      for (let k = 0; k < 10; k++) {
        const c = makeChoices(w, VOCABULARY, VOCABULARY, rng);
        for (let i = 0; i < c.length; i++)
          for (let j = i + 1; j < c.length; j++) expect(conflicts(c[i], c[j]), `${c[i].id}/${c[j].id}`).toBe(false);
      }
    }
  });

  it('pasangan mirip terdeteksi', () => {
    expect(conflicts(getEntry('car')!, getEntry('truck')!)).toBe(true);
    expect(conflicts(getEntry('cat')!, getEntry('dog')!)).toBe(false);
  });

  it('tetap 4 pilihan walau daftar level kecil', () => {
    const cat = getEntry('cat')!;
    const c = makeChoices(cat, [cat], VOCABULARY, seededRng(1));
    expect(c).toHaveLength(4);
  });
});
