import { illustration, paintedCanvas } from './paint';
import type Phaser from 'phaser';
import { isFaceless } from './artStyle';
import { pickResolution, rasterizeMarkup } from './TextureFactory';

/**
 * Ilustrasi kosakata dari OpenMoji (https://openmoji.org, CC BY-SA 4.0).
 * File SVG ada di src/art/items/<KODE>.svg dan ikut dibundel ke game.
 *
 * Gambar dibuat menjadi tekstur HANYA saat dibutuhkan (lazy), dan hanya
 * beberapa yang disimpan sekaligus, agar memori HP tetap hemat.
 */
const RAW = import.meta.glob('./items/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const SOURCES = new Map<string, string>();
for (const [path, svg] of Object.entries(RAW)) {
  const code = path.slice(path.lastIndexOf('/') + 1, -4);
  SOURCES.set(code, svg);
}

/**
 * Gaya "faceless" (default): makhluk hidup (orang, ayam, singa, ...) memakai
 * versi tanpa wajah dari src/art/items-faceless/. Gambar lain tidak berubah.
 */
const RAW_FACELESS = import.meta.glob('./items-faceless/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
if (isFaceless) {
  for (const [path, svg] of Object.entries(RAW_FACELESS)) {
    SOURCES.set(path.slice(path.lastIndexOf('/') + 1, -4), svg);
  }
}

for (const [alias,code] of Object.entries({'C-FISH-FOOD':'1F41F','C-BOY':'1F466','C-GIRL':'1F467'})) {
  SOURCES.set(alias, SOURCES.get(code)!);
}

/** Ukuran gambar di papan target (satuan art), sama dengan TARGET_POINTS.itemSize. */
const ITEM_UNITS = 172;
const MAX_CACHED = 14;

export function itemTextureKey(icon: string): string {
  return `item-${icon}`;
}

export function hasItemArt(icon: string): boolean {
  return SOURCES.has(icon);
}

/** Markup SVG mentah (untuk ditampilkan langsung di HTML, mis. LearnScreen). */
export function getItemSvgMarkup(icon: string): string | null {
  return isFaceless && SOURCES.has(icon) ? illustration(icon) : SOURCES.get(icon) ?? null;
}

const order: string[] = [];
const pending = new Map<string, Promise<string>>();

function touch(key: string): void {
  const i = order.indexOf(key);
  if (i >= 0) order.splice(i, 1);
  order.push(key);
}

/**
 * Pastikan tekstur ilustrasi siap. Mengembalikan nama teksturnya.
 * `keep` = tekstur yang sedang tampil di layar dan tidak boleh dihapus.
 */
export function ensureItemTexture(
  textures: Phaser.Textures.TextureManager,
  icon: string,
  dpr: number,
  keep: readonly string[] = [],
): Promise<string> {
  const key = itemTextureKey(icon);
  if (textures.exists(key)) {
    touch(key);
    return Promise.resolve(key);
  }
  const inflight = pending.get(key);
  if (inflight) return inflight;

  const svg = SOURCES.get(icon);
  if (!svg) {
    console.warn(`[Item] ilustrasi "${icon}" tidak ada`);
    return Promise.resolve('item-apple');
  }
  const px = Math.ceil(ITEM_UNITS * pickResolution('char', dpr));
  // Pasang ukuran piksel pada tag <svg> pembungkus.
  const markup = svg.replace(/<svg\b/, `<svg width="${px}" height="${px}"`);
  const original = () => rasterizeMarkup(markup, px, px);
  const job = (isFaceless ? paintedCanvas(icon, px).catch(original) : original())
    .then((canvas) => {
      if (!textures.exists(key)) textures.addCanvas(key, canvas);
      touch(key);
      evict(textures, [key, ...keep]);
      return key;
    })
    .catch((err) => {
      console.error(`[Item] gagal membuat "${icon}":`, err);
      return 'item-apple';
    })
    .finally(() => pending.delete(key));
  pending.set(key, job);
  return job;
}

function evict(textures: Phaser.Textures.TextureManager, keep: readonly string[]): void {
  while (order.length > MAX_CACHED) {
    const idx = order.findIndex((k) => !keep.includes(k));
    if (idx < 0) return;
    const [old] = order.splice(idx, 1);
    if (textures.exists(old)) textures.remove(old);
  }
}
