import { describe, expect, it } from 'vitest';
import { AIM_LIMITS, computeAimAngle, rotate } from './aimMath';

/** Jarak titik T ke garis laras (melalui moncong M dengan arah deg). */
function distToBarrel(pivot: { x: number; y: number }, muzzleLocal: { x: number; y: number }, deg: number, t: { x: number; y: number }) {
  const m = rotate(muzzleLocal.x, muzzleLocal.y, deg);
  const mx = pivot.x + m.x;
  const my = pivot.y + m.y;
  const r = (deg * Math.PI) / 180;
  const ux = Math.cos(r);
  const uy = Math.sin(r);
  return Math.abs((t.x - mx) * uy - (t.y - my) * ux);
}

describe('computeAimAngle', () => {
  const pivot = { x: 200, y: 400 };
  const muzzle = { x: 234, y: 7 }; // sama dengan art: moncong 7 satuan di bawah poros

  it.each([
    [{ x: 900, y: 250 }],
    [{ x: 900, y: 400 }],
    [{ x: 700, y: 330 }],
    [{ x: 1500, y: 100 }],
  ])('garis laras tepat melewati target %o', (target) => {
    const deg = computeAimAngle(pivot, target, muzzle.y);
    expect(distToBarrel(pivot, muzzle, deg, target)).toBeLessThan(0.01);
  });

  it('target di atas → sudut negatif (senjata naik)', () => {
    expect(computeAimAngle(pivot, { x: 800, y: 200 }, 7)).toBeLessThan(0);
  });

  it('sudut dibatasi agar pose tetap wajar', () => {
    expect(computeAimAngle(pivot, { x: 210, y: -2000 }, 7)).toBe(AIM_LIMITS.minDeg);
    expect(computeAimAngle(pivot, { x: 210, y: 3000 }, 7)).toBe(AIM_LIMITS.maxDeg);
  });
});
