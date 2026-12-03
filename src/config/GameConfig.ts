/**
 * Pengaturan global WORD HUNTER.
 * Semua angka "ajaib" dikumpulkan di sini agar mudah diubah tanpa mencari
 * ke seluruh kode.
 */
export const GAME_TITLE = 'WORD HUNTER';
export const GAME_SUBTITLE = 'English Vocabulary Shooting Game';
export const GAME_VERSION = '0.7.0';

/** Aturan permainan (dipakai mulai Phase 6). */
export const RULES = {
  startingLives: 3,
  pointsPerCorrect: 10,
  timeChallengeSeconds: 60,
  levelCount: 10,
  /** Boss Battle (Tahap 6). */
  bossLives: 3,
  /** Jawaban benar berturut-turut sebelum pukulan jadi Critical Hit (-2 HP). */
  bossCriticalStreak: 3,
} as const;

/** Palet warna resmi, diambil dari gambar referensi. */
export const COLORS = {
  jungleDark: 0x1f5130,
  jungleMid: 0x2f7d3c,
  jungleLight: 0x7cc242,
  sky: 0x8fd3f4,
  wood: 0x8a5a2b,
  woodDark: 0x5a3517,
  gold: 0xffd23f,
  orange: 0xff7a1a,
  red: 0xe8402a,
  blue: 0x2f8cff,
  energy: 0x7fe7ff,
  white: 0xffffff,
} as const;

/** Nama-nama scene Phaser (dipakai agar tidak salah ketik). */
export const SCENES = {
  boot: 'BootScene',
  preload: 'PreloadScene',
  arena: 'ArenaScene',
} as const;
