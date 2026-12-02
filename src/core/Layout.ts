/**
 * Layout responsif.
 *
 * Game ini tidak memakai satu ukuran layar tetap. Arena menyesuaikan diri:
 * - LANDSCAPE (komputer / HP miring): karakter kiri, target kanan, seperti
 *   gambar referensi.
 * - PORTRAIT (HP tegak): arena di bagian atas, area jawaban di bawah,
 *   sehingga keyboard HP tidak menutupi target.
 *
 * Fungsi di sini murni perhitungan (tanpa Phaser) agar mudah diuji.
 */
export type Orientation = 'landscape' | 'portrait';

export interface Point {
  x: number;
  y: number;
}

export interface ArenaLayout {
  orientation: Orientation;
  width: number;
  height: number;
  /** Faktor skala objek relatif terhadap desain dasar 1280x720. */
  scale: number;
  /** Tinggi area permainan di kanvas (sisanya untuk HUD/input HTML). */
  playHeight: number;
  groundY: number;
  hunter: Point;
  target: Point;
}

export const DESIGN_WIDTH = 1280;
export const DESIGN_HEIGHT = 720;

export function getOrientation(width: number, height: number): Orientation {
  return width >= height ? 'landscape' : 'portrait';
}

export function computeLayout(width: number, height: number): ArenaLayout {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const orientation = getOrientation(w, h);

  if (orientation === 'landscape') {
    // Panel jawaban menempati ~22% bawah layar.
    const playHeight = h * 0.78;
    const scale = Math.min(w / DESIGN_WIDTH, playHeight / (DESIGN_HEIGHT * 0.78));
    const groundY = playHeight * 0.9;
    return {
      orientation,
      width: w,
      height: h,
      scale,
      playHeight,
      groundY,
      hunter: { x: w * 0.2, y: groundY },
      target: { x: w * 0.75, y: groundY },
    };
  }

  // Portrait: arena di 55% atas layar.
  const playHeight = h * 0.55;
  const scale = Math.min(w / (DESIGN_WIDTH * 0.62), playHeight / (DESIGN_HEIGHT * 0.78));
  const groundY = playHeight * 0.92;
  return {
    orientation,
    width: w,
    height: h,
    scale,
    playHeight,
    groundY,
    hunter: { x: w * 0.24, y: groundY },
    target: { x: w * 0.76, y: groundY },
  };
}
