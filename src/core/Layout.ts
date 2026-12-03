/**
 * Layout responsif (semua angka dalam piksel CSS).
 *
 * - LANDSCAPE (komputer / HP miring): pemburu kiri, target kanan, panel
 *   jawaban melayang di tengah bawah — seperti gambar referensi.
 * - PORTRAIT (HP tegak): arena di bagian atas, panel 4 pilihan jawaban
 *   (2 kolom × 2 baris) di bawah garis tanah, dekat jempol.
 *
 * "unit" = berapa piksel layar untuk 1 satuan gambar karakter. Gambar
 * karakter digambar setinggi ±400 satuan, jadi tinggi karakter = 400 × unit.
 */
export type Orientation = 'landscape' | 'portrait';

export interface Point {
  x: number;
  y: number;
}

export interface ArenaLayout {
  orientation: Orientation;
  /** Layar kecil (HP miring / sangat sempit): UI dibuat lebih ringkas. */
  compact: boolean;
  width: number;
  height: number;
  hudHeight: number;
  groundY: number;
  unit: number;
  /** Titik tengah telapak kaki pemburu. */
  hunter: Point;
  /** Titik tengah bawah tiang papan target. */
  target: Point;
  /** 'overlay' = panel di tengah bawah; 'below' = panel di bawah arena. */
  panelMode: 'overlay' | 'below';
  /** Batas atas yang aman untuk panel jawaban (mode 'below'). */
  panelTop: number;
}

/** Ukuran gambar (satuan art) — harus sama dengan file art. */
export const ART = {
  hunterHeight: 400,
  hunterLeft: 150, // jarak kaki → ujung kiri gambar (syal)
  hunterRight: 240, // jarak kaki → ujung kanan gambar (moncong senjata)
  targetHalfWidth: 180,
} as const;

/** Tinggi yang disediakan untuk panel pilihan jawaban di HP tegak. */
export const PORTRAIT_PANEL = 205;

export function getOrientation(width: number, height: number): Orientation {
  return width >= height ? 'landscape' : 'portrait';
}

export function computeLayout(width: number, height: number, safeTop = 0): ArenaLayout {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const orientation = getOrientation(w, h);
  const compact = h < 500 || w < 520;
  const hudHeight = (compact ? 50 : 72) + safeTop;
  const artWidth = ART.hunterLeft + ART.hunterRight + ART.targetHalfWidth * 2;

  if (orientation === 'landscape') {
    const groundY = Math.round(h * (compact ? 0.9 : 0.87));
    const avail = Math.max(40, groundY - hudHeight - 8);
    const charH = Math.min(avail * 0.92, (w * 0.82 * ART.hunterHeight) / artWidth, 470);
    const unit = charH / ART.hunterHeight;
    const hunterX = Math.max(w * 0.17, ART.hunterLeft * unit + 12);
    const targetX = Math.min(w * 0.8, w - ART.targetHalfWidth * unit - 12);
    return {
      orientation,
      compact,
      width: w,
      height: h,
      hudHeight,
      groundY,
      unit,
      hunter: { x: hunterX, y: groundY + 6 * unit },
      target: { x: targetX, y: groundY + 6 * unit },
      panelMode: 'overlay',
      panelTop: h,
    };
  }

  // Panel 4 pilihan menempel di bawah (mudah dijangkau jempol); arena
  // mengisi sisa layar di atasnya.
  const groundY = Math.round(Math.max(h * 0.5, Math.min(h - PORTRAIT_PANEL, h * 0.78)));
  const avail = Math.max(40, groundY - hudHeight - 12);
  const charH = Math.min(avail * 0.85, ((w - 28) * ART.hunterHeight) / artWidth, 400);
  const unit = charH / ART.hunterHeight;
  return {
    orientation,
    compact,
    width: w,
    height: h,
    hudHeight,
    groundY,
    unit,
    hunter: { x: 10 + ART.hunterLeft * unit, y: groundY + 6 * unit },
    target: { x: w - 10 - ART.targetHalfWidth * unit, y: groundY + 6 * unit },
    panelMode: 'below',
    panelTop: groundY + 22,
  };
}
