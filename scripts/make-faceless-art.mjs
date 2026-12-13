/**
 * Membuat versi TANPA WAJAH dari gambar makhluk hidup (Boss & ilustrasi kata).
 *
 *   node scripts/make-faceless-art.mjs
 *
 * File ASLI tidak diubah. Hasilnya ditulis ke:
 *   src/art/bosses-faceless/*.svg
 *   src/art/items-faceless/*.svg
 * Game memilih set gambar lewat src/art/artStyle.ts (default: faceless).
 *
 * Cara kerja: setiap gambar punya daftar "penanda" (potongan teks unik) dari
 * elemen mata / mulut / hidung / gigi / alis. Elemen yang mengandung penanda
 * itu dihapus, sisanya (badan, bulu, mahkota, dll.) tetap sama.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Hapus SATU baris yang mengandung penanda. */
function dropLine(lines, marker) {
  const i = lines.findIndex((l) => l.includes(marker));
  if (i < 0) throw new Error(`penanda tidak ditemukan: ${marker}`);
  lines.splice(i, 1);
}
/** Hapus seluruh <g>…</g> yang membungkus baris berpenanda. */
function dropGroup(lines, marker) {
  const i = lines.findIndex((l) => l.includes(marker));
  if (i < 0) throw new Error(`penanda tidak ditemukan: ${marker}`);
  let a = i;
  while (a >= 0 && !/^\s*<g[\s>]/.test(lines[a])) a--;
  let b = i;
  while (b < lines.length && !/<\/g>/.test(lines[b])) b++;
  if (a < 0 || b >= lines.length) throw new Error(`grup tidak utuh: ${marker}`);
  lines.splice(a, b - a + 1);
}

const BOSSES = {
  bodyrock: [['g', 'fill="#2c343c"'], ['g', 'br-eye)']],
  'chef-bumbro': [['g', 'cx="106" cy="134"'], ['g', 'M98 180c-10'], ['g', 'M92 116c8-7'], ['l', 'cb-snout)']],
  familor: [['g', 'cx="110" cy="124"'], ['g', 'm112 166 6 12'], ['g', 'M98 106c6-7']],
  fangrath: [['g', 'fg-muzzle)'], ['g', 'm102 178 8 20'], ['g', 'fg-eye)"/>'], ['g', 'M80 104c10-8']],
  fruitarax: [['g', 'fx-beak)'], ['g', 'cx="112" cy="106"'], ['l', 'M92 86c10-10']],
  homeguard: [['g', 'hg-glow)'], ['l', 'm104 212 12 14'], ['g', 'M70 124c8-8']],
  schoowise: [['g', 'cx="102" cy="130" r="28" fill="#fffdf6"'], ['g', 'cx="104" cy="132" r="11"'], ['g', 'stroke="url(#sw-gold)" stroke-width="5"'], ['l', 'M128 148l-13 18']],
  stormrix: [['g', 'cx="102" cy="108"'], ['g', 'm104 168 7 16'], ['g', 'M86 88c8-9']],
  transbot: [['g', 'tb-glow)"/>\n'], ['l', 'M104 128v10']],
  vegmor: [['l', 'M128 182c-30 0-54-16'], ['l', 'M128 182c30 0 54-16'], ['g', 'm80 134 10 24'], ['g', 'cx="100" cy="92"'], ['l', 'M84 70c8-8'], ['l', 'M176 70c-8-8']],
};

mkdirSync('src/art/bosses-faceless', { recursive: true });
for (const [name, ops] of Object.entries(BOSSES)) {
  const lines = readFileSync(`src/art/bosses/${name}.svg`, 'utf8').split('\n');
  for (const [kind, marker] of ops) {
    try {
      (kind === 'g' ? dropGroup : dropLine)(lines, marker.replace(/\n$/, ''));
    } catch (e) {
      console.error(`[${name}]`, e.message);
      process.exitCode = 1;
    }
  }
  writeFileSync(`src/art/bosses-faceless/${name}.svg`, lines.join('\n'));
}
console.log('Boss tanpa wajah: selesai');

// ───────────── Ilustrasi kata: hanya yang BERNYAWA yang punya wajah ─────────────
// (Mata/telinga/hidung/mulut sebagai kosakata anggota tubuh sengaja dibiarkan,
//  karena gambar itulah yang diajarkan.)
/** Hapus SEMUA baris yang mengandung penanda (ada gambar yang menggandakan elemen). */
function dropAll(lines, marker) {
  let n = 0;
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].includes(marker)) {
      lines.splice(i, 1);
      n++;
    }
  }
  if (!n) throw new Error(`penanda tidak ditemukan: ${marker}`);
}

const ITEMS = {
  // orang
  '1F466': ['M42,33c0,1.1', 'M34,33c0,1.1', 'M32.8,39.2'],
  '1F467': ['M42,31c0,1.1', 'M34,31c0,1.1', 'M32.8,38.2'],
  '1F468': ['M41.9,30c0,1.1', 'M33.9,30c0,1.1', 'M32.9,38.2'],
  '1F469': ['M42,29.9c0,1.1', 'M34,29.9c0,1.1', 'M33,38.1c1.9'],
  '1F474': ['m38.1 37.89a3.629', 'm31.1 35.89a3.491', 'm41.1 35.89a3.491', 'm42 28.89a2', 'm34 28.89a2'],
  '1F475': ['M38,38 c-1.2', 'M31,36c0,1-1,2-1,2', 'M41,36c0,1,1,2,1,2', 'M41.9,29c0,1.1', 'M33.9,29c0,1.1'],
  '1F476': ['M27,28c0,0,1-1,2-1', 'M41,28c0,0,1-1,2-1', 'cx="36" cy="35.5" r="3"', 'M32.7,35.6C31.6', 'M41,35c0,0-0.5'],
  // hewan
  '1F414': ['fill="#F1B31C" d="M36,43c0,0,18-1', 'cx="27" cy="39"', 'cx="45" cy="39"', 'M36.02,43c0,0,18-1'],
  '1F981': ['cx="28.7782"', 'cx="43.4629"', 'M40.3928,43.0656', 'M42.9467,39.9822', 'x1="36.0282" x2="36.0282"', 'M30.5366,55.5239', 'fill="#FFFFFF" stroke="none" d="M47.671', 'fill="#FFFFFF" stroke="none" d="M27.671', 'M19.456,45.1873', 'M53.6231,46.2342'],
  // gambar kepala (kosakata "head"): kepala polos tanpa wajah
  'C-HEAD': ['cx="28" cy="34"', 'cx="44" cy="34"', 'M30 45c2 2', 'cx="25" cy="40"', 'cx="47" cy="40"'],
};

mkdirSync('src/art/items-faceless', { recursive: true });
for (const [code, markers] of Object.entries(ITEMS)) {
  const lines = readFileSync(`src/art/items/${code}.svg`, 'utf8').split('\n');
  for (const m of markers) {
    try {
      dropAll(lines, m);
    } catch (e) {
      console.error(`[${code}]`, e.message);
      process.exitCode = 1;
    }
  }
  writeFileSync(`src/art/items-faceless/${code}.svg`, lines.join('\n'));
}
console.log('Ilustrasi kata tanpa wajah: selesai');
