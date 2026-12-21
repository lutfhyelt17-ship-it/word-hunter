import { describe, expect, it } from 'vitest';
import { ART, computeLayout, getOrientation } from './Layout';

/** Layar landscape yang harus didukung (piksel CSS). */
const LANDSCAPE: Array<[string, number, number]> = [
  ['Full HD', 1920, 1080],
  ['Laptop 16:9', 1280, 720],
  ['Laptop 16:10', 1440, 900],
  ['Tablet 4:3', 1024, 768],
  ['Tablet Android', 1280, 800],
  ['HP miring 19.5:9', 844, 390],
  ['Pixel 7 miring', 915, 412],
  ['HP Android kecil miring', 640, 360],
  ['HP 20:9 miring', 800, 360],
];

describe('Layout', () => {
  it('mendeteksi orientasi', () => {
    expect(getOrientation(1280, 720)).toBe('landscape');
    expect(getOrientation(390, 844)).toBe('portrait');
  });

  describe.each(LANDSCAPE)('landscape %s (%i×%i)', (_name, w, h) => {
    const L = computeLayout(w, h);
    const hunterLeft = L.hunter.x - ART.hunterLeft * L.unit;
    const hunterRight = L.hunter.x + ART.hunterRight * L.unit;
    const board = L.battleBoard;
    const boardLeft = board.x - ART.targetHalfWidth * board.unit;
    const boardRight = board.x + ART.targetHalfWidth * board.unit;
    const boardTop = board.y - ART.targetHeight * board.unit;

    it('memakai layout landscape dengan panel di bawah', () => {
      expect(L.orientation).toBe('landscape');
      expect(L.panelMode).toBe('overlay');
      expect(L.panel.top + L.panel.height + L.panel.bottom).toBeCloseTo(h, 0);
    });

    it('katak di kiri, papan di tengah, Boss di kanan — tidak bertumpuk', () => {
      expect(hunterLeft).toBeGreaterThanOrEqual(0);
      expect(hunterRight).toBeLessThan(boardLeft);
      expect(board.x).toBeCloseTo(w / 2, 0);
      const bossLeft = L.boss.x - L.boss.maxWidth / 2;
      expect(bossLeft).toBeGreaterThanOrEqual(boardRight);
      expect(L.boss.x + L.boss.maxWidth / 2).toBeLessThanOrEqual(w);
    });

    it('tidak ada karakter yang tertutup HUD atau panel jawaban', () => {
      // Kepala di bawah HUD.
      expect(L.groundY - ART.hunterHeight * L.unit).toBeGreaterThanOrEqual(L.hudHeight);
      expect(boardTop).toBeGreaterThanOrEqual(L.hudHeight);
      expect(L.boss.y - L.boss.maxHeight).toBeGreaterThanOrEqual(L.hudHeight);
      // Kaki di atas panel jawaban.
      expect(L.groundY).toBeLessThanOrEqual(L.panel.top);
    });

    it('ukuran tetap nyaman: karakter jelas & tombol mudah disentuh', () => {
      expect(L.unit * ART.hunterHeight).toBeGreaterThanOrEqual(140);
      expect(Math.min(L.boss.maxWidth, L.boss.maxHeight)).toBeGreaterThanOrEqual(150);
      expect(L.panel.buttonHeight).toBeGreaterThanOrEqual(44);
      // Lebar satu tombol pilihan.
      expect((L.panel.width - 40) / L.panel.cols).toBeGreaterThanOrEqual(110);
    });

    it('papan kata mode biasa juga muat di kanan katak', () => {
      const left = L.target.x - ART.targetHalfWidth * L.targetUnit;
      expect(left).toBeGreaterThan(hunterRight);
      expect(L.target.x + ART.targetHalfWidth * L.targetUnit).toBeLessThanOrEqual(w);
    });
  });

  it('HP miring yang pendek memakai 4 tombol dalam satu baris', () => {
    expect(computeLayout(844, 390).panel.cols).toBe(4);
    expect(computeLayout(1280, 720).panel.cols).toBe(2);
  });

  it.each([
    [390, 844],
    [360, 640],
    [360, 800],
    [412, 915],
  ])('portrait alternatif: pemburu & target muat, panel 2×2 di bawah (%i×%i)', (w, h) => {
    const L = computeLayout(w, h);
    expect(L.orientation).toBe('portrait');
    expect(L.panelMode).toBe('below');
    const hunterLeft = L.hunter.x - ART.hunterLeft * L.unit;
    const hunterRight = L.hunter.x + ART.hunterRight * L.unit;
    expect(hunterLeft).toBeGreaterThanOrEqual(0);
    expect(L.target.x + ART.targetHalfWidth * L.unit).toBeLessThanOrEqual(w);
    expect(hunterRight).toBeLessThan(L.target.x - ART.targetHalfWidth * L.unit);
    expect(L.panelTop).toBeGreaterThan(L.groundY);
    expect(h - L.panelTop).toBeGreaterThanOrEqual(170);
  });
});

it.each([[320,568],[360,640],[390,844],[768,1024],[568,320],[844,390],[1024,768],[1280,720],[1440,900]])('menyediakan jalur tembak %i × %i', (w,h)=>{
  const l=computeLayout(w,h);
  const tip=l.hunter.x+ART.hunterRight*l.unit;
  expect(l.target.x-180*l.targetUnit-tip).toBeGreaterThanOrEqual(w*.17);
  expect(l.battleBoard.x-180*l.battleBoard.unit-tip).toBeGreaterThanOrEqual(w*.082);
  expect(l.hunter.y-ART.hunterHeight*l.unit).toBeGreaterThan(l.hudHeight-2);
  expect(l.hunter.y).toBeLessThan(l.panel.top);
});
