/**
 * Deteksi tabrakan "sapuan" (swept): memeriksa seluruh garis yang dilalui
 * proyektil dalam satu frame, bukan hanya posisi akhirnya. Jadi proyektil
 * secepat apa pun (atau HP yang patah-patah) tidak bisa "menembus" target.
 */
import type { Vec } from './aimMath';

/**
 * Titik pertama segmen p0→p1 menyentuh lingkaran (pusat c, radius r).
 * @returns t dalam [0,1] (0 = p0, 1 = p1) atau null bila tidak kena.
 */
export function segmentCircleHit(p0: Vec, p1: Vec, c: Vec, r: number): number | null {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const fx = p0.x - c.x;
  const fy = p0.y - c.y;
  // Sudah di dalam lingkaran sejak awal.
  if (fx * fx + fy * fy <= r * r) return 0;
  const a = dx * dx + dy * dy;
  if (a === 0) return null;
  const b = 2 * (fx * dx + fy * dy);
  const cc = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * a * cc;
  if (disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t >= 0 && t <= 1 ? t : null;
}

export function lerp(p0: Vec, p1: Vec, t: number): Vec {
  return { x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t };
}
