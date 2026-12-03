import { BOSS } from '../config/GameConfig';
import { CATEGORY_LABELS, type Category } from './vocabulary';

/**
 * 10 Boss Battle — satu per level, tema sama dengan kategori level tsb.
 * Gambar ada di src/art/bosses/<icon>.svg.
 */
export interface BossDef {
  levelId: number;
  id: string;
  name: string;
  category: Category;
  icon: string;
  quote: string;
}

export const BOSSES: readonly BossDef[] = [
  { levelId: 1, id: 'fangrath', name: 'Fangrath', category: 'animals', icon: 'fangrath', quote: 'Grrr... sebutkan namaku dalam bahasa Inggris!' },
  { levelId: 2, id: 'fruitarax', name: 'Fruitarax', category: 'fruits', icon: 'fruitarax', quote: 'Manis di luar, sulit di dalam!' },
  { levelId: 3, id: 'vegmor', name: 'Vegmor', category: 'vegetables', icon: 'vegmor', quote: 'Aku tumbuh dari kata-kata yang kau lupakan!' },
  { levelId: 4, id: 'chef-bumbro', name: 'Chef Bumbro', category: 'food', icon: 'chef-bumbro', quote: 'Siap menyantap jawaban yang salah!' },
  { levelId: 5, id: 'bodyrock', name: 'Bodyrock', category: 'body', icon: 'bodyrock', quote: 'Kuat seperti batu, keras seperti ujian!' },
  { levelId: 6, id: 'familor', name: 'Familor', category: 'family', icon: 'familor', quote: 'Raja dari segala keluarga kata!' },
  { levelId: 7, id: 'schoowise', name: 'Schoowise', category: 'school', icon: 'schoowise', quote: 'Ujian sesungguhnya baru saja dimulai.' },
  { levelId: 8, id: 'homeguard', name: 'Homeguard', category: 'household', icon: 'homeguard', quote: 'Rumahku, perangkapmu!' },
  { levelId: 9, id: 'transbot', name: 'Transbot', category: 'transportation', icon: 'transbot', quote: 'Kecepatan maksimum: jawab atau kalah!' },
  { levelId: 10, id: 'stormrix', name: 'Stormrix', category: 'nature', icon: 'stormrix', quote: 'Badai terakhir sebelum kau menjadi juara!' },
];

export function getBoss(levelId: number): BossDef {
  const b = BOSSES.find((x) => x.levelId === levelId);
  if (!b) throw new Error(`Boss untuk level ${levelId} tidak ada`);
  return b;
}

export function bossCategoryLabel(b: BossDef): string {
  return CATEGORY_LABELS[b.category].id;
}

const clampLevel = (levelId: number): number =>
  Math.min(BOSS.questions.length, Math.max(1, Math.floor(levelId)));

/** Batas waktu per soal (detik) berdasarkan tingkat level. null = tanpa batas (Practice Boss). */
export function bossTimeLimit(levelId: number, practice: boolean): number | null {
  if (practice) return null;
  return BOSS.timeLimits[clampLevel(levelId) - 1];
}

/**
 * Jumlah soal Boss di level ini (lihat tabel BOSS.questions).
 * Soalnya diambil dari gabungan kosakata Level 1..levelId.
 */
export function bossQuestionCount(levelId: number): number {
  return BOSS.questions[clampLevel(levelId) - 1];
}
