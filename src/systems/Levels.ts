import { CATEGORIES, CATEGORY_LABELS, type Category } from '../data/vocabulary';

/**
 * 10 Level Adventure — TEPAT 1 kategori kurikulum per level, 10 kosakata
 * baru per level (lihat src/data/vocabulary.ts).
 *
 * Alur tiap level (Tahap 5):
 *   1. LearnScreen menampilkan 10 kosakata baru level ini (gambar +
 *      arti + tombol dengar).
 *   2. Vocabulary Hunt: tembak ke-10 kata itu (tanpa batas waktu — ini
 *      sesi BELAJAR, bukan ujian).
 *   3. (Tahap 6) Boss Battle kumulatif menguji semua kata sejak Level 1.
 *   4. Level berikutnya terbuka.
 *
 * Boss Battle punya sistem waktu & HP sendiri (lihat rencana Tahap 6),
 * jadi `timeLimit` di sini sengaja selalu null untuk Vocabulary Hunt.
 */
export interface LevelDef {
  id: number;
  name: string;
  category: Category;
  /** Jumlah jawaban benar untuk menyelesaikan Vocabulary Hunt (selalu 10). */
  goal: number;
  lives: number;
  /** Batas waktu Vocabulary Hunt; selalu null (lihat catatan di atas). */
  timeLimit: number | null;
}

export const WORDS_PER_LEVEL = 10;
export const LEVEL_COUNT = CATEGORIES.length;

export const LEVELS: readonly LevelDef[] = CATEGORIES.map((category, i) => ({
  id: i + 1,
  name: CATEGORY_LABELS[category].id,
  category,
  goal: WORDS_PER_LEVEL,
  lives: 3,
  timeLimit: null,
}));

export function getLevel(id: number): LevelDef {
  const lv = LEVELS.find((l) => l.id === id);
  if (!lv) throw new Error(`Level ${id} tidak ada`);
  return lv;
}
