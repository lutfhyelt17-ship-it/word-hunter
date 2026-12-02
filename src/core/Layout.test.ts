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
    [412, 480], // HP tegak dengan keyboard terbuka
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

  it('portrait menaruh panel di bawah arena', () => {
    const L = computeLayout(390, 844);
    expect(L.panelMode).toBe('below');
    expect(L.panelTop).toBeGreaterThan(L.groundY);
  });
});
