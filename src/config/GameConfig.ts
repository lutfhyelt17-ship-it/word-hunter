/**
 * Pengaturan global WORD HUNTER.
 * Semua angka "ajaib" dikumpulkan di sini agar mudah diubah tanpa mencari
 * ke seluruh kode.
 */
export const GAME_TITLE = 'WORD HUNTER';
export const GAME_SUBTITLE = 'English Vocabulary Shooting Game';
export const GAME_VERSION = '2.0.0';

/** Aturan permainan (dipakai mulai Phase 6). */
export const RULES = {
  startingLives: 3,
  pointsPerCorrect: 10,
  timeChallengeSeconds: 60,
  levelCount: 10,
} as const;

/**
 * BOSS BATTLE — semua angka yang boleh disetel ada di sini.
 *
 * `questions[i]` = jumlah soal Boss di Level (i+1). Soal diambil dari
 * SELURUH kosakata Level 1..N (bank kosakata pemain), bukan hanya level itu,
 * sehingga kata lama ikut diulang. Jumlahnya sengaja LEBIH SEDIKIT dari
 * bank kosakata mulai Level 2 agar pertarungan tidak terlalu panjang —
 * pemilihan kata mana yang keluar diatur AdaptiveSelector.
 */
export const BOSS = {
  /** Nyawa pemain saat melawan Boss. */
  lives: 3,
  /** Jawaban benar berturut-turut sebelum pukulan jadi Critical Hit (-2 HP). */
  criticalStreak: 3,
  /** Jumlah soal per level (indeks 0 = Level 1). */
  questions: [10, 15, 20, 25, 30, 35, 40, 45, 50, 50],
  /** Batas waktu menjawab per soal, dalam detik (indeks 0 = Level 1). */
  timeLimits: [12, 12, 11, 10, 10, 9, 9, 8, 8, 7],
} as const;

/**
 * Ambang penguasaan kosakata (adaptive review).
 * Satu jawaban benar TIDAK langsung berarti kata dikuasai — perlu minimal
 * `masteredCorrect` jawaban benar DAN akurasi minimal `masteredAccuracy`.
 */
export const MASTERY = {
  /** Akurasi minimum (0–1) untuk status "Sudah dikuasai". */
  masteredAccuracy: 0.85,
  /** Jumlah jawaban benar minimum untuk status "Sudah dikuasai". */
  masteredCorrect: 3,
  /** Akurasi minimum (0–1) untuk status "Sedang dipelajari". */
  learningAccuracy: 0.6,
} as const;

/**
 * Pembobotan pemilihan soal Boss. Semakin besar bobot sebuah kata,
 * semakin besar peluangnya terpilih. Kata yang sudah dikuasai tetap
 * mendapat bobot minimum agar tidak pernah benar-benar hilang.
 */
export const SELECTION_WEIGHTS = {
  /** Bobot dasar setiap kata. */
  base: 1,
  /** Tambahan untuk kata yang belum pernah muncul sama sekali. */
  unseen: 2.5,
  /** Pengali tingkat kesalahan: bobot += (salah/percobaan) × ini. */
  wrongRate: 4,
  /** Pengali kelambatan menjawab (0–1 dari fastMs..slowMs). */
  slow: 2,
  /** Jawaban secepat ini (ms) dianggap sudah lancar. */
  fastMs: 3500,
  /** Jawaban selambat ini (ms) dianggap paling sulit. */
  slowMs: 9000,
  /** Tambahan maksimum karena sudah lama tidak diulang. */
  stale: 1.5,
  /** Berapa hari sampai bobot "lama tidak diulang" mencapai maksimum. */
  staleDays: 7,
  /** Pengali bobot untuk kata yang sudah dikuasai (tetap bisa muncul). */
  masteredFactor: 0.5,
  /** Bobot minimum — menjamin semua kata punya peluang. */
  min: 0.35,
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
