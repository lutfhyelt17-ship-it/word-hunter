import { describe, expect, it } from 'vitest';
import { computeLayout, getOrientation } from './Layout';

describe('Layout', () => {
  it('mendeteksi orientasi', () => {
    expect(getOrientation(1280, 720)).toBe('landscape');
    expect(getOrientation(390, 844)).toBe('portrait');
  });

  it.each([
    [1920, 1080],
    [1280, 720],
    [844, 390], // HP miring
    [390, 844], // HP tegak
    [360, 640], // HP Android kecil
  ])('pemburu di kiri, target di kanan, semua di dalam layar (%i×%i)', (w, h) => {
    const L = computeLayout(w, h);
    expect(L.hunter.x).toBeLessThan(L.target.x);
    for (const p of [L.hunter, L.target]) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(w);
      expect(p.y).toBeLessThanOrEqual(L.playHeight);
    }
    expect(L.scale).toBeGreaterThan(0);
    expect(L.playHeight).toBeLessThan(h);
  });
});
