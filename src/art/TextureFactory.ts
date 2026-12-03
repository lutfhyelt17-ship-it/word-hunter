import type Phaser from 'phaser';
import type { ArtAsset, ArtKind } from './ArtAsset';

/** Resolusi (piksel tekstur per satuan art) yang dipakai tiap gambar. */
const resolutionOf = new Map<string, number>();

/** Skala yang harus dipasang ke sprite agar 1 satuan art = 1 piksel CSS. */
export function artScale(key: string): number {
  return 1 / (resolutionOf.get(key) ?? 1);
}

/** Pilih resolusi rasterisasi sesuai ketajaman layar (DPR). */
export function pickResolution(kind: ArtKind, dpr: number): number {
  if (kind === 'bg') return Math.min(1.5, Math.max(1, dpr * 0.75));
  return Math.min(2.4, Math.max(1.2, dpr * 1.2));
}

function svgMarkup(asset: ArtAsset, res: number): { markup: string; w: number; h: number } {
  const [x, y, bw, bh] = asset.box;
  const w = Math.ceil(bw * res);
  const h = Math.ceil(bh * res);
  const markup =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${bw} ${bh}" ` +
    `width="${w}" height="${h}" preserveAspectRatio="none">${asset.svg}</svg>`;
  return { markup, w, h };
}

async function rasterize(asset: ArtAsset, res: number): Promise<HTMLCanvasElement> {
  const { markup, w, h } = svgMarkup(asset, res);
  return rasterizeMarkup(markup, w, h);
}

/** Ubah teks SVG lengkap menjadi kanvas berukuran w×h piksel. */
export async function rasterizeMarkup(markup: string, w: number, h: number): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D tidak tersedia');
    ctx.drawImage(img, 0, 0, w, h);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Mengubah semua SVG menjadi tekstur Phaser. Jika satu gambar gagal, game
 * tetap jalan dengan kotak pengganti (dan error dicatat di Console).
 */
export async function buildTextures(
  textures: Phaser.Textures.TextureManager,
  assets: ArtAsset[],
  dpr: number,
  onProgress: (done: number, total: number) => void,
): Promise<string[]> {
  const failed: string[] = [];
  let done = 0;
  await Promise.all(
    assets.map(async (asset) => {
      const res = pickResolution(asset.kind, dpr);
      try {
        const canvas = await rasterize(asset, res);
        if (textures.exists(asset.key)) textures.remove(asset.key);
        textures.addCanvas(asset.key, canvas);
        resolutionOf.set(asset.key, res);
      } catch (err) {
        console.error(`[Art] gagal membuat gambar "${asset.key}":`, err);
        failed.push(asset.key);
        const c = document.createElement('canvas');
        c.width = Math.ceil(asset.box[2]);
        c.height = Math.ceil(asset.box[3]);
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ff00ff';
          ctx.fillRect(0, 0, c.width, c.height);
        }
        textures.addCanvas(asset.key, c);
        resolutionOf.set(asset.key, 1);
      } finally {
        done += 1;
        onProgress(done, assets.length);
      }
    }),
  );
  return failed;
}
