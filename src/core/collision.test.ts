import { describe, expect, it } from 'vitest';
import { lerp, segmentCircleHit } from './collision';

describe('segmentCircleHit', () => {
  const c = { x: 100, y: 0 };

  it('mengenai lingkaran & mengembalikan titik masuk pertama', () => {
    const t = segmentCircleHit({ x: 0, y: 0 }, { x: 200, y: 0 }, c, 10);
    expect(t).toBeCloseTo(0.45);
    expect(lerp({ x: 0, y: 0 }, { x: 200, y: 0 }, t!).x).toBeCloseTo(90);
  });

  it('tidak "menembus" walau langkahnya sangat besar', () => {
    // Satu frame melompat dari kiri ke jauh di kanan target.
    expect(segmentCircleHit({ x: 0, y: 0 }, { x: 5000, y: 0 }, c, 10)).not.toBeNull();
  });

  it('meleset bila garis lewat di samping', () => {
    expect(segmentCircleHit({ x: 0, y: 30 }, { x: 200, y: 30 }, c, 10)).toBeNull();
  });

  it('belum sampai → null', () => {
    expect(segmentCircleHit({ x: 0, y: 0 }, { x: 50, y: 0 }, c, 10)).toBeNull();
  });

  it('mulai di dalam lingkaran → langsung kena (t=0)', () => {
    expect(segmentCircleHit({ x: 98, y: 0 }, { x: 120, y: 0 }, c, 10)).toBe(0);
  });
});
