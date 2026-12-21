import { describe, expect, it } from 'vitest';
import { getBossSvgMarkup } from '../art/bossArt';
import { BOSSES, bossTimeLimit, getBoss } from './bosses';
import { CATEGORIES } from './vocabulary';

describe('BOSSES', () => {
  it('ada tepat 10 boss, satu per level 1-10, kategori sesuai kurikulum', () => {
    expect(BOSSES).toHaveLength(10);
    BOSSES.forEach((b, i) => {
      expect(b.levelId).toBe(i + 1);
      expect(b.category).toBe(CATEGORIES[i]);
    });
  });

  it('tiap boss punya gambar SVG', () => {
    for (const b of BOSSES) expect(getBossSvgMarkup(b.icon), b.id).toBeTruthy();
  });

  it('getBoss mengembalikan boss yang benar', () => {
    expect(getBoss(1).id).toBe('fangrath');
    expect(getBoss(10).id).toBe('stormrix');
  });

  it('batas waktu per soal menurun sesuai tingkat level, null untuk Practice Boss', () => {
    expect(bossTimeLimit(1, false)).toBe(12);
    expect(bossTimeLimit(4, false)).toBe(10);
    expect(bossTimeLimit(8, false)).toBe(8);
    expect(bossTimeLimit(5, true)).toBeNull();
  });
});
