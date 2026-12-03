import { RULES } from '../config/GameConfig';
import { SaveStorage, storage as defaultStorage } from '../core/Storage';
import type { GameMode, SessionSummary } from './GameSession';

export interface WordStat {
  seen: number;
  correct: number;
  wrong: number;
  /** Waktu terakhir muncul (ms sejak 1970). */
  last: number;
}

export interface ProgressData {
  highScores: Record<GameMode, number>;
  /** Level tertinggi yang sudah terbuka (1–10). */
  unlocked: number;
  /** Bintang & skor terbaik per level. */
  levels: Record<string, { stars: number; best: number }>;
  /** Data belajar per kata. */
  words: Record<string, WordStat>;
  totals: { games: number; correct: number; wrong: number };
}

export function emptyProgress(): ProgressData {
  return {
    highScores: { practice: 0, time: 0, level: 0 },
    unlocked: 1,
    levels: {},
    words: {},
    totals: { games: 0, correct: 0, wrong: 0 },
  };
}

export interface RecordResult {
  newHighScore: boolean;
  previousHigh: number;
  unlockedLevel: number | null;
}

/**
 * Menyimpan kemajuan pemain di LocalStorage: skor tertinggi, level yang
 * terbuka, bintang tiap level, dan statistik belajar per kata.
 */
export class ProgressStore {
  private static readonly KEY = 'progress';
  private readonly storage: SaveStorage;
  private data: ProgressData;

  constructor(storage: SaveStorage = defaultStorage) {
    this.storage = storage;
    this.data = ProgressStore.sanitize(storage.load<Partial<ProgressData> | null>(ProgressStore.KEY, null));
  }

  /** Data lama/rusak diperbaiki agar game tidak error. */
  private static sanitize(raw: Partial<ProgressData> | null): ProgressData {
    const base = emptyProgress();
    if (!raw || typeof raw !== 'object') return base;
    const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
    return {
      highScores: {
        practice: num(raw.highScores?.practice, 0),
        time: num(raw.highScores?.time, 0),
        level: num(raw.highScores?.level, 0),
      },
      unlocked: Math.min(RULES.levelCount, Math.max(1, Math.floor(num(raw.unlocked, 1)))),
      levels: raw.levels && typeof raw.levels === 'object' ? raw.levels : {},
      words: raw.words && typeof raw.words === 'object' ? raw.words : {},
      totals: {
        games: num(raw.totals?.games, 0),
        correct: num(raw.totals?.correct, 0),
        wrong: num(raw.totals?.wrong, 0),
      },
    };
  }

  get(): Readonly<ProgressData> {
    return this.data;
  }

  highScore(mode: GameMode): number {
    return this.data.highScores[mode];
  }

  isUnlocked(levelId: number): boolean {
    return levelId <= this.data.unlocked;
  }

  /** Catat satu kata yang dijawab (benar/salah). */
  recordAnswer(wordId: string, correct: boolean, now = Date.now()): void {
    const w = (this.data.words[wordId] ??= { seen: 0, correct: 0, wrong: 0, last: 0 });
    w.seen += 1;
    if (correct) w.correct += 1;
    else w.wrong += 1;
    w.last = now;
    this.save();
  }

  /** Catat hasil akhir permainan. */
  recordGame(s: SessionSummary): RecordResult {
    const d = this.data;
    const previousHigh = d.highScores[s.mode];
    const newHighScore = s.score > previousHigh && s.score > 0;
    if (newHighScore) d.highScores[s.mode] = s.score;
    d.totals.games += 1;
    d.totals.correct += s.correct;
    d.totals.wrong += s.wrong;

    let unlockedLevel: number | null = null;
    if (s.mode === 'level' && s.levelId !== null) {
      const key = String(s.levelId);
      const prev = d.levels[key] ?? { stars: 0, best: 0 };
      d.levels[key] = { stars: Math.max(prev.stars, s.stars), best: Math.max(prev.best, s.score) };
      if (s.won && s.levelId < RULES.levelCount && d.unlocked === s.levelId) {
        d.unlocked = s.levelId + 1;
        unlockedLevel = d.unlocked;
      }
    }
    this.save();
    return { newHighScore, previousHigh, unlockedLevel };
  }

  reset(): void {
    this.data = emptyProgress();
    this.save();
  }

  private save(): void {
    this.storage.save(ProgressStore.KEY, this.data);
  }
}

export const progress = new ProgressStore();
