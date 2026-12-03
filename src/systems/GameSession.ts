import { RULES } from '../config/GameConfig';
import { type Rng } from '../core/random';
import type { Category, Difficulty, VocabEntry } from '../data/vocabulary';
import { isCorrectAnswer } from './AnswerValidator';
import { getLevel } from './Levels';
import { ScoreSystem } from './ScoreSystem';
import { filterWords, WordPicker } from './WordPicker';

export type GameMode = 'practice' | 'time' | 'level';
export type EndReason = 'lives' | 'time' | 'cleared' | 'quit';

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
  minDifficulty?: Difficulty;
  maxDifficulty?: Difficulty;
}

/** Pengaturan siap pakai untuk tiap mode. */
export function configFor(mode: GameMode, levelId = 1): SessionConfig {
  if (mode === 'practice') return { mode, lives: null, timeLimit: null, goal: null, levelId: null };
  if (mode === 'time')
    return { mode, lives: RULES.startingLives, timeLimit: RULES.timeChallengeSeconds, goal: null, levelId: null };
  const L = getLevel(levelId);
  return {
    mode,
    lives: L.lives,
    timeLimit: L.timeLimit,
    goal: L.goal,
    levelId: L.id,
    categories: L.categories,
    minDifficulty: L.minDifficulty,
    maxDifficulty: L.maxDifficulty,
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
}

export interface AnswerOutcome {
  correct: boolean;
  entry: VocabEntry;
  points: number;
  bonus: number;
  streak: number;
  lostLife: boolean;
  ended: EndReason | null;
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
}

/**
 * GameSession: "otak" satu permainan, tanpa gambar sama sekali.
 * Scene cukup memanggil submit()/skip()/next()/tick() lalu menampilkan
 * hasilnya. Karena murni logika, semua aturan bisa dites otomatis.
 */
export class GameSession {
  readonly config: SessionConfig;
  readonly score = new ScoreSystem();
  private readonly picker: WordPicker;
  private lives: number | null;
  private timeLeft: number | null;
  private ended: EndReason | null = null;
  private currentWord: VocabEntry;
  private missed = new Map<string, VocabEntry>();
  private seen = new Map<string, VocabEntry>();
  /** Kata saat ini sudah dijawab benar & menunggu next(). */
  private awaitingNext = false;

  constructor(config: SessionConfig, vocabulary: readonly VocabEntry[], rng: Rng = Math.random) {
    this.config = config;
    this.lives = config.lives;
    this.timeLeft = config.timeLimit;
    let pool = filterWords(vocabulary, config);
    if (pool.length === 0) pool = [...vocabulary];
    this.picker = new WordPicker(pool, rng);
    this.currentWord = this.picker.next();
    this.seen.set(this.currentWord.id, this.currentWord);
  }

  get current(): VocabEntry {
    return this.currentWord;
  }

  get isOver(): boolean {
    return this.ended !== null;
  }

  /** Periksa jawaban pemain. */
  submit(text: string): AnswerOutcome {
    const entry = this.currentWord;
    if (this.ended || this.awaitingNext) {
      return { correct: false, entry, points: 0, bonus: 0, streak: this.score.streak, lostLife: false, ended: this.ended };
    }
    if (isCorrectAnswer(entry, text)) {
      const gain = this.score.addCorrect();
      this.awaitingNext = true;
      if (this.config.goal !== null && this.score.correct >= this.config.goal) this.ended = 'cleared';
      return { correct: true, entry, points: gain.points, bonus: gain.bonus, streak: gain.streak, lostLife: false, ended: this.ended };
    }
    this.score.addWrong();
    this.missed.set(entry.id, entry);
    this.picker.markMissed(entry);
    let lostLife = false;
    if (this.lives !== null) {
      this.lives = Math.max(0, this.lives - 1);
      lostLife = true;
      if (this.lives === 0) this.ended = 'lives';
    }
    return { correct: false, entry, points: 0, bonus: 0, streak: 0, lostLife, ended: this.ended };
  }

  /** Ambil kata berikutnya (setelah animasi tembakan selesai). */
  next(): VocabEntry {
    this.awaitingNext = false;
    this.currentWord = this.picker.next();
    this.seen.set(this.currentWord.id, this.currentWord);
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
    if (this.ended || this.timeLeft === null) return this.ended;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft === 0) this.ended = 'time';
    return this.ended;
  }

  quit(): void {
    if (!this.ended) this.ended = 'quit';
  }

  state(): SessionState {
    const s = this.score;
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
    };
  }

  summary(): SessionSummary {
    const st = this.state();
    const reason = this.ended ?? 'quit';
    const won = this.config.mode === 'level' && reason === 'cleared';
    return { ...st, reason, stars: rateStars(st, won), won, missed: [...this.missed.values()], seen: [...this.seen.values()] };
  }
}

/** Penilaian bintang 0–3. */
export function rateStars(s: SessionState, won: boolean): number {
  if (s.mode === 'level') {
    if (!won) return 0;
    return Math.max(1, Math.min(3, s.lives ?? 3));
  }
  if (s.correct === 0) return 0;
  const enough = s.mode === 'time' ? s.correct >= 12 : s.correct >= 10;
  if (s.accuracy >= 90 && enough) return 3;
  if (s.accuracy >= 70) return 2;
  return 1;
}
