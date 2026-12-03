import { describe, expect, it } from 'vitest';
import { ART, computeLayout, getOrientation } from './Layout';

describe('Layout', () => {
  it('mendeteksi orientasi', () => {
    expect(getOrientation(1280, 720)).toBe('landscape');
    expect(getOrientation(390, 844)).toBe('portrait');
  });

  it.each([
    [1920, 1080],
    [1280, 720],
    [1024, 768],
    [844, 390], // HP miring
    [390, 844], // HP tegak
    [360, 640], // HP Android kecil
    [390, 844], // iPhone 12-an
    [360, 800], // HP 720×1600 (dpr 2)
    [412, 915], // Pixel 7
  ])('pemburu & target muat di layar dan tidak bertumpuk (%i×%i)', (w, h) => {
    const L = computeLayout(w, h);
    const hunterLeft = L.hunter.x - ART.hunterLeft * L.unit;
    const hunterRight = L.hunter.x + ART.hunterRight * L.unit;
    const targetLeft = L.target.x - ART.targetHalfWidth * L.unit;
    const targetRight = L.target.x + ART.targetHalfWidth * L.unit;
    expect(hunterLeft).toBeGreaterThanOrEqual(0);
    expect(targetRight).toBeLessThanOrEqual(w);
    expect(hunterRight).toBeLessThan(targetLeft);
    // Kepala karakter tidak tertutup HUD.
    expect(L.groundY - ART.hunterHeight * L.unit).toBeGreaterThanOrEqual(L.hudHeight - 1);
    expect(L.unit).toBeGreaterThan(0.2);
  });

  it.each([
    [360, 640],
    [390, 844],
    [360, 800],
  ])('portrait: panel 4 pilihan muat di bawah arena (%i×%i)', (w, h) => {
    const L = computeLayout(w, h);
    expect(L.panelMode).toBe('below');
    expect(L.panelTop).toBeGreaterThan(L.groundY);
    // Ruang untuk 2 baris tombol (≥ 44px) + judul + jarak.
    expect(h - L.panelTop).toBeGreaterThanOrEqual(170);
  });
});
