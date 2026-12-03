/**
 * Menyalin ilustrasi OpenMoji yang dipakai oleh database kosakata ke
 * src/art/items/. Dijalankan oleh developer saat menambah kata baru:
 *
 *   node scripts/import-illustrations.mjs <folder openmoji>/color/svg
 *
 * Ilustrasi: OpenMoji (https://openmoji.org), lisensi CC BY-SA 4.0.
 */
import { copyFileSync, existsSync, readFileSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

const src = process.argv[2];
if (!src || !existsSync(src)) {
  console.error('Pakai: node scripts/import-illustrations.mjs <folder openmoji color/svg>');
  process.exit(1);
}
const vocab = readFileSync('src/data/vocabulary.ts', 'utf8');
const codes = [...vocab.matchAll(/^w\('[^']+',\s*'[^']*',\s*'[^']*',\s*'([0-9A-F-]+)'/gm)].map((m) => m[1]);
const dest = 'src/art/items';
const wanted = new Set(codes);
let missing = 0;
for (const code of wanted) {
  const from = join(src, `${code}.svg`);
  if (!existsSync(from)) {
    console.error('TIDAK ADA:', code);
    missing++;
    continue;
  }
  copyFileSync(from, join(dest, `${code}.svg`));
}
for (const f of readdirSync(dest)) {
  if (f.endsWith('.svg') && !wanted.has(f.replace('.svg', ''))) unlinkSync(join(dest, f));
}
console.log(`${wanted.size - missing} ilustrasi disalin, ${missing} tidak ditemukan.`);
process.exit(missing ? 1 : 0);
