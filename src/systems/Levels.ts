import type { Category, Difficulty } from '../data/vocabulary';

/**
 * Daftar 10 level Level Adventure. Makin tinggi level:
 * - kategori makin beragam,
 * - kata makin panjang/sulit,
 * - target (jumlah kata yang harus ditembak) makin banyak,
 * - level 8–10 ditambah batas waktu.
 */
export interface LevelDef {
  id: number;
  name: string;
  categories: readonly Category[];
  minDifficulty: Difficulty;
  maxDifficulty: Difficulty;
  /** Jumlah jawaban benar untuk menyelesaikan level. */
  goal: number;
  lives: number;
  /** Batas waktu (detik) atau null = tanpa batas. */
  timeLimit: number | null;
}

export const LEVELS: readonly LevelDef[] = [
  { id: 1, name: 'Hutan Pemula', categories: ['animals', 'fruits', 'nature'], minDifficulty: 1, maxDifficulty: 1, goal: 5, lives: 3, timeLimit: null },
  { id: 2, name: 'Dapur Hutan', categories: ['food', 'body'], minDifficulty: 1, maxDifficulty: 1, goal: 6, lives: 3, timeLimit: null },
  { id: 3, name: 'Desa Kecil', categories: ['school', 'household', 'transportation'], minDifficulty: 1, maxDifficulty: 1, goal: 7, lives: 3, timeLimit: null },
  { id: 4, name: 'Kebun Ajaib', categories: ['animals', 'fruits', 'vegetables'], minDifficulty: 1, maxDifficulty: 2, goal: 8, lives: 3, timeLimit: null },
  { id: 5, name: 'Pasar Rimba', categories: ['food', 'body', 'activities'], minDifficulty: 1, maxDifficulty: 2, goal: 9, lives: 3, timeLimit: null },
  { id: 6, name: 'Kota Kayu', categories: ['school', 'household', 'transportation', 'nature'], minDifficulty: 1, maxDifficulty: 2, goal: 10, lives: 3, timeLimit: null },
  { id: 7, name: 'Sungai Liar', categories: ['animals', 'fruits', 'vegetables', 'food', 'body'], minDifficulty: 1, maxDifficulty: 3, goal: 10, lives: 3, timeLimit: null },
  { id: 8, name: 'Lembah Kabut', categories: ['school', 'household', 'transportation', 'nature', 'activities'], minDifficulty: 1, maxDifficulty: 3, goal: 12, lives: 3, timeLimit: 120 },
  { id: 9, name: 'Gunung Berapi', categories: ['animals', 'fruits', 'vegetables', 'food', 'body', 'school', 'household', 'transportation', 'nature', 'activities'], minDifficulty: 2, maxDifficulty: 3, goal: 12, lives: 3, timeLimit: 110 },
  { id: 10, name: 'Kuil Sang Juara', categories: ['animals', 'fruits', 'vegetables', 'food', 'body', 'school', 'household', 'transportation', 'nature', 'activities'], minDifficulty: 2, maxDifficulty: 3, goal: 15, lives: 3, timeLimit: 120 },
];

export function getLevel(id: number): LevelDef {
  const level = LEVELS.find((l) => l.id === id);
  if (!level) throw new Error(`Level ${id} tidak ada`);
  return level;
}
