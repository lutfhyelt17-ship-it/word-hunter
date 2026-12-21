/**
 * Layout responsif (semua angka dalam piksel CSS).
 *
 * LANDSCAPE (layout utama, desain 16:9 — komputer, tablet & HP miring):
 *
 *   ┌───────────────────── HUD (logo, nyawa, koin, skor, level, soal, timer, pause) ─┐
 *   │                                                       [ BOSS HP ████████  ]  │
 *   │   🐸 KATAK            ┌──────────┐                        👹 BOSS             │
 *   │   + blaster  ───────▶ │  PAPAN   │                     (besar, kanan)        │
 *   │                       │  KATA    │                                           │
 *   │ ══════════ tanah ═════╧══════════╧══════════════════════════════════════════  │
 *   │            ┌──── 🔊  Apa bahasa Inggrisnya? ────┐                             │
 *   │            │   [ CHICKEN ]      [ BREAD ]        │  ← panel jawaban bawah      │
 *   │            │   [ SOUP    ]      [ CHEESE ]       │                             │
 *   └───────────────────────────────────────────────────────────────────────────────┘
 *
 * Kaki karakter berdiri TEPAT di atas panel jawaban, jadi panel tidak
 * pernah menutupi karakter. Di layar pendek (HP miring) 4 tombol dibuat
 * satu baris agar arena tetap lega.
 *
 * PORTRAIT (alternatif bila pemain memilih tetap tegak): arena di atas,
 * panel 2×2 di bawah garis tanah, dekat jempol.
 *
 * "unit" = berapa piksel layar untuk 1 satuan gambar karakter.
 */
export type Orientation = 'landscape' | 'portrait';

export interface Point {
  x: number;
  y: number;
}

/** Posisi + skala satu objek (x,y = titik tengah bawah). */
export interface Slot extends Point {
  unit: number;
}

/** Kotak tempat Boss berdiri: x,y = titik tengah kaki; ukuran maksimal. */
export interface BossSlot extends Point {
  maxWidth: number;
  maxHeight: number;
}

/** Geometri panel jawaban bawah (dipakai CSS lewat variabel). */
export interface PanelBox {
  /** Tepi atas kotak panel (tab pertanyaan menonjol setengah di atasnya). */
  top: number;
  width: number;
  height: number;
  /** Jarak tepi bawah panel ke bawah layar. */
  bottom: number;
  /** 2 = grid 2×2, 4 = satu baris. */
  cols: 2 | 4;
  buttonHeight: number;
  tabHeight: number;
}

export interface ArenaLayout {
  orientation: Orientation;
  /** Layar kecil (HP miring / sangat sempit): UI dibuat lebih ringkas. */
  compact: boolean;
  width: number;
  height: number;
  /** Tepi bawah bar HUD (termasuk area aman / notch). */
  hudHeight: number;
  groundY: number;
  /** Skala karakter katak. */
  unit: number;
  /** Titik tengah telapak kaki pemburu. */
  hunter: Point;
  /** Papan kata di mode biasa (tanpa Boss). */
  target: Point;
  targetUnit: number;
  /** Papan kata saat Boss Battle (di tengah, Boss di kanan). */
  battleBoard: Slot;
  boss: BossSlot;
  /** 'overlay' = panel di tengah bawah; 'below' = panel di bawah arena. */
  panelMode: 'overlay' | 'below';
  /** Batas atas yang aman untuk panel jawaban (mode 'below'). */
  panelTop: number;
  panel: PanelBox;
}

/** Ukuran gambar (satuan art) — harus sama dengan file art. */
export const ART = {
  hunterHeight: 400,
  hunterLeft: 150, // jarak kaki → ujung kiri gambar (syal)
  hunterRight: 240, // jarak kaki → ujung kanan gambar (moncong senjata)
  targetHalfWidth: 180,
  targetHeight: 425,
} as const;

/** Tinggi yang disediakan untuk panel pilihan jawaban di HP tegak. */
export const PORTRAIT_PANEL = 205;

/** Ruang di atas Boss untuk bar HP Boss. */
export function bossBarReserve(compact: boolean, h = 720): number {
  return compact ? 54 : Math.round(clamp(h * 0.095, 68, 104));
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function getOrientation(width: number, height: number): Orientation {
  return width >= height ? 'landscape' : 'portrait';
}

/** Tinggi bar HUD atas (tanpa area aman). */
function hudBar(h: number, compact: boolean): number {
  if (compact) return h < 420 ? 40 : 44;
  return Math.round(clamp(h * 0.064, 48, 74));
}

export function computeLayout(width: number, height: number, safeTop = 0): ArenaLayout {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const orientation = getOrientation(w, h);
  const compact = h < 500 || w < 520;
  const hudHeight = Math.round(safeTop + 6 + hudBar(h, compact) + 6);

  return orientation === 'landscape'
    ? landscape(w, h, compact, hudHeight)
    : portrait(w, h, compact, hudHeight);
}

function landscape(w: number, h: number, compact: boolean, hudHeight: number): ArenaLayout {
  // ---- Panel jawaban bawah ----
  const cols: 2 | 4 = h < 560 ? 4 : 2;
  const buttonHeight = Math.round(cols === 4 ? clamp(h * 0.16, 56, 64) : clamp(h * 0.085, 50, 76));
  const tabHeight = Math.round(cols === 4 ? 32 : clamp(h * 0.052, 36, 58));
  const gap = cols === 4 ? 8 : 10;
  const padTop = Math.round(tabHeight / 2 + 8);
  const panelHeight = padTop + (cols === 4 ? buttonHeight : buttonHeight * 2 + gap) + 10;
  const bottom = compact ? 6 : 10;
  const panelWidth = Math.round(Math.min(w * (cols === 4 ? (w < 720 ? 0.84 : 0.74) : 0.66), 1180));
  const panelTop = h - bottom - panelHeight;
  const panel: PanelBox = { top: panelTop, width: panelWidth, height: panelHeight, bottom, cols, buttonHeight, tabHeight };

  // Kaki karakter tepat di atas panel → panel tidak menutupi siapa pun.
  const groundY = Math.round(panelTop - 2);
  const arena = Math.max(60, groundY - hudHeight);

  // ---- Papan kata (tengah) ----
  const boardUnit = Math.min((arena - 6) / ART.targetHeight, (w * 0.3) / (ART.targetHalfWidth * 2), 1.3);
  const battleBoard: Slot = { x: w / 2, y: groundY + 4, unit: boardUnit };

  // ---- Katak (kiri) ----
  const boardLeft = battleBoard.x - ART.targetHalfWidth * boardUnit;
  const hunterW = ART.hunterLeft + ART.hunterRight;
  const unit = Math.min(
    (arena * 0.82) / ART.hunterHeight,
    // Moncong senjata harus berhenti sebelum papan kata.
    (boardLeft - 10 - w * .086) / hunterW,
    1.25,
  );
  const hunterX = Math.max(w * 0.12, ART.hunterLeft * unit + 10);
  const x = Math.min(hunterX, boardLeft - .086 * w - ART.hunterRight * unit);
  // Reserve the raised prompt tab only where boots can reach it.
  const nearPanel = x + 185 * unit >= (w - panelWidth) / 2 - 6;
  const hunter = { x, y: nearPanel ? groundY - tabHeight / 2 - 6 : groundY - 1 };

  // ---- Boss (kanan) ----
  const bossLeft = battleBoard.x + ART.targetHalfWidth * boardUnit + 6;
  const bossRight = w - 8;
  const boss: BossSlot = {
    x: (bossLeft + bossRight) / 2,
    y: groundY + 4,
    maxWidth: Math.max(60, bossRight - bossLeft),
    maxHeight: Math.max(60, arena - bossBarReserve(compact, h)),
  };

  // ---- Papan kata mode biasa (tanpa Boss): kanan-tengah ----
  const targetUnit = Math.min(boardUnit * 1.05, (arena - 6) / ART.targetHeight);
  const target = { x: Math.min(w * 0.745, w - ART.targetHalfWidth * targetUnit - 16), y: groundY + 4 };

  return {
    orientation: 'landscape',
    compact,
    width: w,
    height: h,
    hudHeight,
    groundY,
    unit,
    hunter,
    target,
    targetUnit,
    battleBoard,
    boss,
    panelMode: 'overlay',
    panelTop,
    panel,
  };
}

function portrait(w: number, h: number, compact: boolean, hudHeight: number): ArenaLayout {
  // Panel 4 pilihan menempel di bawah (mudah dijangkau jempol); arena
  // mengisi sisa layar di atasnya.
  const lane = Math.min(w * .185, 186);
  const groundY = Math.round(Math.max(h * 0.5, Math.min(h - PORTRAIT_PANEL, h * 0.78)));
  const avail = Math.max(40, groundY - hudHeight - 12);
  const targetUnit = Math.min(w * .405 / 360, avail * .74 / ART.targetHeight, 1.1);
  const charH = Math.min(avail * .78, (w - 20 - lane - 360 * targetUnit) * ART.hunterHeight / 390, 400);
  const unit = charH / ART.hunterHeight;
  const target = { x: w - 10 - ART.targetHalfWidth * targetUnit, y: groundY };
  const panelTop = groundY + 22;
  const bottom = 12;
  const panel: PanelBox = {
    top: panelTop + 16,
    width: Math.min(560, w - 24),
    height: h - panelTop - 16 - bottom,
    bottom,
    cols: 2,
    buttonHeight: 44,
    tabHeight: 34,
  };
  // Boss menjulang di atas papan kata (lihat ArenaScene).
  const boardTop = target.y - ART.targetHeight * targetUnit;
  const size = Math.min(w * .43, Math.max(40, boardTop - hudHeight - bossBarReserve(compact,h) - 14));
  return {
    orientation: 'portrait',
    compact,
    width: w,
    height: h,
    hudHeight,
    groundY,
    unit,
    hunter: { x: 10 + ART.hunterLeft * unit, y: groundY + 6 * unit },
    target,
    targetUnit,
    battleBoard: { ...target, unit: targetUnit },
    boss: {
      x: Math.min(w-size*.56, target.x),
      y: boardTop - 1,
      maxWidth: size,
      maxHeight: size,
    },
    panelMode: 'below',
    panelTop,
    panel,
  };
}
