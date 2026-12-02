/**
 * Semua gambar game WORD HUNTER digambar sebagai SVG (gambar vektor) di
 * dalam kode. Saat game dimuat, SVG diubah menjadi tekstur Phaser dengan
 * resolusi yang pas untuk layar pemain — selalu tajam, file kecil, dan
 * gayanya konsisten karena memakai palet & garis tepi yang sama.
 */
export type ArtKind = 'char' | 'bg';

export interface ArtAsset {
  key: string;
  /** Kotak potong [x, y, lebar, tinggi] dalam satuan art. */
  box: [number, number, number, number];
  /** Isi SVG (tanpa tag <svg> pembungkus). */
  svg: string;
  /** 'char' = dirender lebih tajam, 'bg' = latar (boleh sedikit lembut). */
  kind: ArtKind;
}

export function art(
  key: string,
  box: [number, number, number, number],
  svg: string,
  kind: ArtKind = 'char',
): ArtAsset {
  return { key, box, svg, kind };
}

/** Palet & gaya garis bersama untuk semua gambar. */
export const INK = '#2b1a0e';
export const P = {
  frog: '#6cc83a',
  frogLight: '#a6ea6a',
  frogDark: '#4fa82e',
  belly: '#d6f08c',
  khaki: '#c9a36a',
  khakiDark: '#a37e48',
  hat: '#d9b77a',
  hatDark: '#b8925a',
  leather: '#7a4a22',
  leatherLight: '#9a6232',
  scarf: '#e33b2e',
  scarfDark: '#c42a20',
  blue: '#2f6fe0',
  blueLight: '#79b0ff',
  orange: '#ff8a1f',
  metal: '#3b4150',
  metalLight: '#555e6b',
  energy: '#7fe7ff',
  energyLight: '#e6fdff',
  blush: '#ff8fa0',
  white: '#ffffff',
} as const;

/** Atribut garis tepi kartun (outline tebal & membulat). */
export const OL = (w = 5) =>
  `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

/** Generator angka acak dengan seed tetap → dekorasi selalu sama. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
