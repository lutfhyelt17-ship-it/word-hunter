import { BOSS, RULES } from '../config/GameConfig';
import { type Rng } from '../core/random';
import { bossQuestionCount, bossTimeLimit } from '../data/bosses';
import type { Category, VocabEntry } from '../data/vocabulary';
import { wordsUpTo } from '../data/vocabulary';
import { selectQuestions, type WordStats } from './AdaptiveSelector';
import { ChoiceDealer } from './ChoiceGenerator';
import { getLevel } from './Levels';
import { ScoreSystem } from './ScoreSystem';
import { filterWords, WordPicker } from './WordPicker';

export type GameMode = 'practice' | 'time' | 'level' | 'boss';
export type EndReason = 'lives' | 'time' | 'cleared' | 'quit' | 'escaped';

export interface SessionConfig {
  mode: GameMode;
  /** null = nyawa tak terbatas (Practice). */
  lives: number | null;
  /** Detik; null = tanpa batas waktu. */
  timeLimit: number | null;
  /** Jumlah benar untuk menang; null = tanpa target. */
  goal: number | null;
  levelId: number | null;
  categories?: readonly Category[];
  /** Boss Battle saja: detik per soal (null = Practice Boss, tanpa batas). */
  questionTimeLimit?: number | null;
}

/** Pengaturan siap pakai untuk tiap mode. `practice` di sini = Practice Boss (tanpa waktu). */
export function configFor(mode: GameMode, levelId = 1, opts: { practice?: boolean } = {}): SessionConfig {
  if (mode === 'practice') return { mode, lives: null, timeLimit: null, goal: null, levelId: null };
  if (mode === 'time')
    return { mode, lives: RULES.startingLives, timeLimit: RULES.timeChallengeSeconds, goal: null, levelId: null };
  if (mode === 'boss') {
    // Jumlah soal dari tabel BOSS.questions, diambil dari gabungan
    // kosakata Level 1..levelId (bank kosakata pemain).
    const questions = Math.min(bossQuestionCount(levelId), wordsUpTo(levelId).length);
    return {
      mode,
      lives: BOSS.lives,
      timeLimit: null,
      goal: questions,
      levelId,
      questionTimeLimit: bossTimeLimit(levelId, opts.practice ?? false),
    };
  }
  const L = getLevel(levelId);
  return {
    mode,
    lives: L.lives,
    timeLimit: L.timeLimit,
    goal: L.goal,
    levelId: L.id,
    categories: [L.category],
  };
}

export interface SessionState {
  mode: GameMode;
  levelId: number | null;
  score: number;
  lives: number | null;
  maxLives: number | null;
  timeLeft: number | null;
  correct: number;
  wrong: number;
  streak: number;
  bestStreak: number;
  accuracy: number;
  goal: number | null;
  ended: EndReason | null;
  /** Boss Battle saja (null di mode lain). */
  bossHp: number | null;
  bossMaxHp: number | null;
  questionTimeLeft: number | null;
  questionTimeLimit: number | null;
  /** Soal ke berapa yang sedang tampil (1-based) — untuk tampilan "12/30". */
  questionNo: number;
  /** Total soal dalam pertandingan ini (Boss Battle); null = tanpa batas. */
  questionTotal: number | null;
  /** Rata-rata waktu menjawab sejauh ini (ms). */
  avgAnswerMs: number;
}

export interface AnswerOutcome {
  correct: boolean;
  /** Kata yang ditanyakan (jawaban benar). */
  entry: VocabEntry;
  /** Pilihan yang disentuh pemain ('' = waktu soal habis, Boss Battle). */
  chosenId: string;
  /** false = jawaban diabaikan (sudah dijawab / permainan selesai). */
  accepted: boolean;
  points: number;
  bonus: number;
  streak: number;
  lostLife: boolean;
  ended: EndReason | null;
  /** Boss Battle: pukulan ini Critical Hit (-2 HP)? */
  crit?: boolean;
  /** Lama pemain berpikir untuk soal ini (ms). */
  elapsedMs: number;
}

export interface SessionSummary extends SessionState {
  reason: EndReason;
  /** 0–3 bintang. */
  stars: number;
  /** Level berhasil diselesaikan? (khusus Level Adventure) */
  won: boolean;
  /** Kata yang pernah dijawab salah — untuk Review Vocabulary. */
  missed: VocabEntry[];
  /** Semua kata yang muncul di permainan ini. */
  seen: VocabEntry[];
  /** Kata yang dijawab BENAR di permainan ini. */
  solved: VocabEntry[];
}

/**
 * GameSession: "otak" satu permainan, tanpa gambar sama sekali.
 * Scene cukup memanggil submit()/skip()/next()/tick() lalu menampilkan
 * hasilnya. Karena murni logika, semua aturan bisa dites otomatis.
 */
export class GameSession {
  readonly config: SessionConfig;
  readonly score = new ScoreSystem();
  private readonly picker: WordPicker | null;
  private readonly dealer: ChoiceDealer;
  private readonly pool: VocabEntry[];
  private readonly allWords: readonly VocabEntry[];
  private currentChoices: VocabEntry[] = [];
  /** Pilihan salah yang sudah disentuh untuk soal ini (Practice). */
  private usedWrong = new Set<string>();
  private lives: number | null;
  private timeLeft: number | null;
  private ended: EndReason | null = null;
  private currentWord: VocabEntry;
  private missed = new Map<string, VocabEntry>();
  private seen = new Map<string, VocabEntry>();
  private solved = new Map<string, VocabEntry>();
  /** Kata saat ini sudah dijawab benar & menunggu next(). */
  private awaitingNext = false;
  /** Boss Battle: sisa kata yang BELUM ditanyakan (tiap kata tepat sekali). */
  private bossQueue: VocabEntry[] = [];
  private bossHp = 0;
  private bossMaxHp = 0;
  /** Jawaban benar berturut-turut (Boss Battle) → dipakai untuk Critical Hit. */
  private critStreak = 0;
  private questionTimeLeft: number | null = null;
  /** Jumlah soal yang sudah ditampilkan (termasuk yang sedang tampil). */
  private asked = 1;
  private readonly questionTotal: number | null;
  /** Waktu berpikir untuk soal yang sedang tampil (detik). */
  private qElapsed = 0;
  private answeredMs: number[] = [];

  /**
   * @param stats Riwayat belajar pemain — dipakai Boss Battle untuk memilih
   *   soal secara adaptif (kata yang masih sulit lebih sering muncul).
   */
  constructor(
    config: SessionConfig,
    vocabulary: readonly VocabEntry[],
    rng: Rng = Math.random,
    opts: { stats?: WordStats; now?: number } = {},
  ) {
    this.config = config;
    this.lives = config.lives;
    this.timeLeft = config.timeLimit;
    this.allWords = vocabulary;
    this.dealer = new ChoiceDealer(rng);
    if (config.mode === 'boss') {
      const cumPool = wordsUpTo(config.levelId ?? 1);
      this.pool = cumPool.length ? cumPool : [...vocabulary];
      const want = Math.min(config.goal ?? this.pool.length, this.pool.length);
      this.bossQueue = selectQuestions(this.pool, want, opts.stats ?? {}, rng, opts.now);
      this.bossMaxHp = this.bossQueue.length;
      this.bossHp = this.bossMaxHp;
      this.questionTotal = this.bossQueue.length;
      this.picker = null;
      this.currentWord = this.bossQueue.shift()!;
    } else {
      this.questionTotal = null;
      let pool = filterWords(vocabulary, config);
      if (pool.length === 0) pool = [...vocabulary];
      this.pool = pool;
      this.picker = new WordPicker(pool, rng);
      this.currentWord = this.picker.next();
    }
    this.prepare();
  }

  private prepare(): void {
    this.seen.set(this.currentWord.id, this.currentWord);
    this.currentChoices = this.dealer.deal(this.currentWord, this.pool, this.allWords);
    this.usedWrong.clear();
    this.questionTimeLeft = this.config.questionTimeLimit ?? null;
    this.qElapsed = 0;
  }

  /** Lama berpikir untuk soal yang sedang tampil, dalam milidetik. */
  private takeElapsedMs(): number {
    const ms = Math.round(this.qElapsed * 1000);
    this.answeredMs.push(ms);
    return ms;
  }

  /** 4 pilihan jawaban untuk soal saat ini (urutan sudah diacak). */
  get choices(): readonly VocabEntry[] {
    return this.currentChoices;
  }

  get current(): VocabEntry {
    return this.currentWord;
  }

  get isOver(): boolean {
    return this.ended !== null;
  }

  /** Apakah soal sedang menunggu next() (sudah dijawab benar / salah di mode bernyawa). */
  get waitingForNext(): boolean {
    return this.awaitingNext;
  }

  /**
   * Pemain menyentuh salah satu pilihan (berdasarkan ID kata).
   * Pengaman: soal yang sudah dijawab tidak bisa dijawab lagi, sehingga
   * sentuhan ganda tidak dihitung dua kali.
   */
  choose(choiceId: string): AnswerOutcome {
    const entry = this.currentWord;
    const ignored: AnswerOutcome = {
      correct: false, entry, chosenId: choiceId, accepted: false, points: 0, bonus: 0,
      streak: this.score.streak, lostLife: false, ended: this.ended, elapsedMs: 0,
    };
    if (this.ended || this.awaitingNext || this.usedWrong.has(choiceId)) return ignored;
    if (!this.currentChoices.some((c) => c.id === choiceId)) return ignored;

    if (choiceId === entry.id) {
      const gain = this.score.addCorrect();
      const elapsedMs = this.takeElapsedMs();
      this.awaitingNext = true;
      this.solved.set(entry.id, entry);
      let crit = false;
      if (this.config.mode === 'boss') {
        this.critStreak++;
        crit = this.critStreak >= BOSS.criticalStreak;
        this.bossHp = Math.max(0, this.bossHp - (crit ? 2 : 1));
        if (this.bossHp === 0) this.ended = 'cleared';
        else if (this.bossQueue.length === 0) this.ended = 'escaped';
      } else if (this.config.goal !== null && this.score.correct >= this.config.goal) {
        this.ended = 'cleared';
      }
      return { correct: true, entry, chosenId: choiceId, accepted: true, points: gain.points, bonus: gain.bonus, streak: gain.streak, lostLife: false, ended: this.ended, crit, elapsedMs };
    }

    return this.applyWrong(entry, choiceId);
  }

  /**
   * Boss Battle: dipanggil tiap tick (lewat scene). Bila waktu soal habis dan
   * pemain belum menjawab, dihitung otomatis sebagai jawaban SALAH.
   */
  timeoutCheck(): AnswerOutcome | null {
    if (this.config.mode !== 'boss' || this.ended || this.awaitingNext) return null;
    if (this.questionTimeLeft === null || this.questionTimeLeft > 0) return null;
    return this.applyWrong(this.currentWord, '');
  }

  /** Jawaban SALAH (atau waktu soal habis saat Boss Battle, chosenId=''). */
  private applyWrong(entry: VocabEntry, chosenId: string): AnswerOutcome {
    this.score.addWrong();
    const elapsedMs = this.takeElapsedMs();
    this.missed.set(entry.id, entry);
    if (this.config.mode === 'boss') {
      this.critStreak = 0;
    } else {
      this.picker!.markMissed(entry);
    }
    if (chosenId) this.usedWrong.add(chosenId);
    let lostLife = false;
    if (this.lives !== null) {
      this.lives = Math.max(0, this.lives - 1);
      lostLife = true;
      if (this.lives === 0) this.ended = 'lives';
    }
    if (!this.ended && this.config.mode === 'boss' && this.bossQueue.length === 0) this.ended = 'escaped';
    // Practice: boleh mencoba lagi pada soal yang sama.
    // Mode lain: soal ditutup, lanjut ke kata berikutnya.
    if (this.config.mode !== 'practice') this.awaitingNext = true;
    return { correct: false, entry, chosenId, accepted: true, points: 0, bonus: 0, streak: 0, lostLife, ended: this.ended, elapsedMs };
  }

  /** Ambil kata berikutnya (setelah animasi tembakan selesai). */
  next(): VocabEntry {
    this.awaitingNext = false;
    this.currentWord = this.config.mode === 'boss' ? this.bossQueue.shift()! : this.picker!.next();
    this.asked++;
    this.prepare();
    return this.currentWord;
  }

  /** Lewati kata (khusus Practice). Tidak menambah skor/kesalahan. */
  skip(): VocabEntry | null {
    if (this.config.mode !== 'practice' || this.ended) return null;
    this.missed.set(this.currentWord.id, this.currentWord);
    return this.next();
  }

  /** Majukan timer. dt dalam detik. Mengembalikan alasan selesai bila habis. */
  tick(dt: number): EndReason | null {
    if (this.ended) return this.ended;
    if (this.timeLeft !== null) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft === 0) this.ended = 'time';
    }
    if (!this.awaitingNext) {
      this.qElapsed += dt;
      if (this.config.mode === 'boss' && this.questionTimeLeft !== null) {
        this.questionTimeLeft = Math.max(0, this.questionTimeLeft - dt);
      }
    }
    return this.ended;
  }

  quit(): void {
    if (!this.ended) this.ended = 'quit';
  }

  state(): SessionState {
    const s = this.score;
    const isBoss = this.config.mode === 'boss';
    return {
      mode: this.config.mode,
      levelId: this.config.levelId,
      score: s.score,
      lives: this.lives,
      maxLives: this.config.lives,
      timeLeft: this.timeLeft,
      correct: s.correct,
      wrong: s.wrong,
      streak: s.streak,
      bestStreak: s.bestStreak,
      accuracy: s.accuracy,
      goal: this.config.goal,
      ended: this.ended,
      bossHp: isBoss ? this.bossHp : null,
      bossMaxHp: isBoss ? this.bossMaxHp : null,
      questionTimeLeft: isBoss ? this.questionTimeLeft : null,
      questionTimeLimit: isBoss ? (this.config.questionTimeLimit ?? null) : null,
      questionNo: this.asked,
      questionTotal: this.questionTotal,
      avgAnswerMs: this.answeredMs.length
        ? Math.round(this.answeredMs.reduce((a, b) => a + b, 0) / this.answeredMs.length)
        : 0,
    };
  }

  summary(): SessionSummary {
    const st = this.state();
    const reason = this.ended ?? 'quit';
    const won = (this.config.mode === 'level' || this.config.mode === 'boss') && reason === 'cleared';
    return {
      ...st,
      reason,
      stars: rateStars(st, won),
      won,
      missed: [...this.missed.values()],
      seen: [...this.seen.values()],
      solved: [...this.solved.values()],
    };
  }
}

/** Penilaian bintang 0–3. */
export function rateStars(s: SessionState, won: boolean): number {
  if (s.mode === 'level' || s.mode === 'boss') {
    if (!won) return 0;
    return Math.max(1, Math.min(3, s.lives ?? 3));
  }
  if (s.correct === 0) return 0;
  const enough = s.mode === 'time' ? s.correct >= 12 : s.correct >= 10;
  if (s.accuracy >= 90 && enough) return 3;
  if (s.accuracy >= 70) return 2;
  return 1;
}
