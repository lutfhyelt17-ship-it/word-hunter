import { illustration, paintedCanvas } from './paint';
import type Phaser from 'phaser';
import { isFaceless } from './artStyle';
import { pickResolution, rasterizeMarkup } from './TextureFactory';

/**
 * Gambar Boss (buatan sendiri). Dipakai dua cara:
 * - markup SVG langsung di overlay HTML (BossHud, BossIntro),
 * - tekstur Phaser untuk karakter Boss di arena (BossActor).
 */
const RAW_CLASSIC = import.meta.glob('./bosses/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const RAW_FACELESS = import.meta.glob('./bosses-faceless/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
// Gaya "faceless" (default): Boss tanpa wajah. Gaya "classic": Boss lama berwajah.
const RAW = isFaceless ? RAW_FACELESS : RAW_CLASSIC;

const SOURCES = new Map<string, string>();
for (const [path, svg] of Object.entries(RAW)) {
  const name = path.slice(path.lastIndexOf('/') + 1, -4);
  SOURCES.set(name, svg);
}

export function getBossSvgMarkup(icon: string): string | null {
  return isFaceless && SOURCES.has(icon) ? illustration(icon) : SOURCES.get(icon) ?? null;
}

export function bossTextureKey(icon: string): string {
  return `boss-${icon}`;
}

/** Tinggi gambar Boss dalam satuan art (dipakai BossActor & rasterisasi). */
export const BOSS_UNITS = 560;

const pending = new Map<string, Promise<string | null>>();

/**
 * Siapkan tekstur Boss untuk dipakai di arena (Phaser). Hanya Boss yang
 * sedang dilawan yang dibuat teksturnya, lalu dibuang saat pertarungan
 * selesai (lihat BossActor.destroy) agar memori HP tetap hemat.
 */
export function ensureBossTexture(
  textures: Phaser.Textures.TextureManager,
  icon: string,
  dpr: number,
): Promise<string | null> {
  const key = bossTextureKey(icon);
  if (textures.exists(key)) return Promise.resolve(key);
  const inflight = pending.get(key);
  if (inflight) return inflight;

  const svg = SOURCES.get(icon);
  if (!svg) {
    console.warn(`[Boss] gambar "${icon}" tidak ada`);
    return Promise.resolve(null);
  }
  const px = Math.ceil(BOSS_UNITS * pickResolution('char', dpr));
  const markup = svg.replace(/<svg\b/, `<svg width="${px}" height="${px}"`);
  const original = () => rasterizeMarkup(markup, px, px);
  const job = (isFaceless ? paintedCanvas(icon, px).catch(original) : original())
    .then((canvas) => {
      if (!textures.exists(key)) textures.addCanvas(key, canvas);
      return key;
    })
    .catch((err) => {
      console.error(`[Boss] gagal membuat "${icon}":`, err);
      return null;
    })
    .finally(() => pending.delete(key));
  pending.set(key, job);
  return job;
}
