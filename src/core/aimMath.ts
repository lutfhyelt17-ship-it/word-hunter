/**
 * Matematika bidikan (murni, tanpa Phaser → mudah diuji).
 *
 * Senjata berputar di poros bahu. Moncong tidak tepat segaris dengan poros
 * (sedikit lebih rendah), jadi sudut harus dikoreksi agar GARIS LARAS —
 * bukan garis dari bahu — tepat mengarah ke target.
 */
export interface Vec {
  x: number;
  y: number;
}

export const AIM_LIMITS = { minDeg: -35, maxDeg: 25 } as const;

/**
 * @param pivot   titik poros bahu (dunia)
 * @param target  titik yang dibidik (dunia)
 * @param perp    jarak tegak lurus laras dari poros (dunia; + = ke bawah)
 * @returns sudut senjata dalam derajat (negatif = mengarah ke atas)
 */
export function computeAimAngle(pivot: Vec, target: Vec, perp: number): number {
  const dx = target.x - pivot.x;
  const dy = target.y - pivot.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-6) return 0;
  const base = Math.atan2(dy, dx);
  const ratio = Math.max(-1, Math.min(1, perp / dist));
  const deg = ((base - Math.asin(ratio)) * 180) / Math.PI;
  return Math.max(AIM_LIMITS.minDeg, Math.min(AIM_LIMITS.maxDeg, deg));
}

/** Memutar titik lokal (lx, ly) sebesar deg derajat di sekitar origin. */
export function rotate(lx: number, ly: number, deg: number): Vec {
  const r = (deg * Math.PI) / 180;
  return { x: lx * Math.cos(r) - ly * Math.sin(r), y: lx * Math.sin(r) + ly * Math.cos(r) };
}
