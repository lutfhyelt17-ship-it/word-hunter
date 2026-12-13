import { describe, expect, it } from 'vitest';
import { HUNTER_ART } from './hunterArt';
import { HUNTER_KID_ART } from './hunterKidArt';

const raw = (glob: Record<string, string>) =>
  Object.fromEntries(Object.entries(glob).map(([p, s]) => [p.slice(p.lastIndexOf('/') + 1, -4), s]));
const bosses = raw(import.meta.glob('./bosses/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>);
const bossesFaceless = raw(import.meta.glob('./bosses-faceless/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>);
const items = raw(import.meta.glob('./items/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>);
const itemsFaceless = raw(import.meta.glob('./items-faceless/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>);

describe('gaya gambar faceless', () => {
  it('pemburu anak punya bagian & kotak yang sama dengan katak (rig tidak berubah)', () => {
    expect(HUNTER_KID_ART.map((a) => a.key)).toEqual(HUNTER_ART.map((a) => a.key));
    for (const a of HUNTER_ART) {
      const kid = HUNTER_KID_ART.find((k) => k.key === a.key)!;
      expect(kid.box, a.key).toEqual(a.box);
    }
  });
  it('tidak ada mata/mulut yang digambar pada pemburu anak', () => {
    const face = ['hunter-eyes-open', 'hunter-eyes-happy', 'hunter-eyes-blink', 'hunter-mouth-smile', 'hunter-mouth-sad'];
    for (const key of face) expect(HUNTER_KID_ART.find((a) => a.key === key)!.svg.trim(), key).toBe('');
    // Kepala = bentuk polos tanpa lingkaran mata.
    expect(HUNTER_KID_ART.find((a) => a.key === 'hunter-head')!.svg).not.toMatch(/<circle/);
  });
  it('setiap Boss punya versi tanpa wajah yang lebih sedikit elemennya', () => {
    expect(Object.keys(bossesFaceless).sort()).toEqual(Object.keys(bosses).sort());
    for (const name of Object.keys(bosses)) {
      expect(bossesFaceless[name]!.length, name).toBeLessThan(bosses[name]!.length);
      expect(bossesFaceless[name]).toContain('</svg>');
    }
  });
  it('gambar kata tanpa wajah punya aslinya & lebih ringkas', () => {
    expect(Object.keys(itemsFaceless).length).toBeGreaterThanOrEqual(10);
    for (const code of Object.keys(itemsFaceless)) {
      expect(items[code], code).toBeDefined();
      expect(itemsFaceless[code]!.length, code).toBeLessThan(items[code]!.length);
    }
  });
  it('file gambar asli tidak diubah: katak lama masih ada', () => {
    expect(HUNTER_ART.find((a) => a.key === 'hunter-eyes-open')!.svg).toContain('circle');
    expect(Object.keys(bosses)).toHaveLength(10);
  });
});
