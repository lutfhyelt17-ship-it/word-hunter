import {items,tasks,count,recover,practice,today,type Rewards} from './Rewards';
import { MASTERY, RULES } from '../config/GameConfig';
import { SaveStorage, storage as defaultStorage } from '../core/Storage';
import { BADGES } from '../data/badges';
import { VOCABULARY } from '../data/vocabulary';
import type { GameMode, SessionSummary } from './GameSession';

/** Riwayat belajar satu kosakata. */
export interface WordStat {
  /** Jumlah percobaan (berapa kali kata ini ditanyakan & dijawab). */
  seen: number;
  correct: number;
  wrong: number;
  /** Waktu terakhir muncul (ms sejak 1970). */
  last: number;
  /** Total waktu menjawab (ms) — rata-rata = totalMs / seen. */
  totalMs: number;
}

export function emptyWordStat(): WordStat {
  return { seen: 0, correct: 0, wrong: 0, last: 0, totalMs: 0 };
}

/**
 * Status penguasaan satu kata (3 kategori, ambangnya di MASTERY):
 * - 'struggling' = belum dikuasai (sering salah / belum pernah dijawab),
 * - 'learning'   = sedang dipelajari (mulai bisa, belum konsisten),
 * - 'mastered'   = sudah dikuasai (akurasi tinggi & cukup sering benar).
 */
export type WordStatus = 'struggling' | 'learning' | 'mastered';

/** Akurasi 0–1. Kata yang belum pernah dijawab bernilai 0. */
export function wordAccuracy(stat: WordStat | undefined): number {
  if (!stat || stat.seen === 0) return 0;
  return stat.correct / stat.seen;
}

/** Rata-rata waktu menjawab dalam milidetik (0 bila belum pernah dijawab). */
export function wordAvgMs(stat: WordStat | undefined): number {
  if (!stat || stat.seen === 0) return 0;
  return stat.totalMs / stat.seen;
}

/** Kata ini belum pernah ditanyakan sama sekali? */
export function isNewWord(stat: WordStat | undefined): boolean {
  return !stat || stat.seen === 0;
}

export function wordStatus(stat: WordStat | undefined): WordStatus {
  if (isNewWord(stat)) return 'struggling';
  const acc = wordAccuracy(stat);
  if (stat!.correct >= MASTERY.masteredCorrect && acc >= MASTERY.masteredAccuracy) return 'mastered';
  if (acc >= MASTERY.learningAccuracy) return 'learning';
  return 'struggling';
}

export interface LevelProgress {
  /** Bintang Vocabulary Hunt. */
  stars: number;
  best: number;
  huntCleared: boolean;
  bossCleared: boolean;
  bossStars: number;
}

export interface ProgressData {
  highScores: Record<GameMode, number>;
  /** Level tertinggi yang sudah terbuka (1–10) — maju setelah Boss-nya dikalahkan. */
  unlocked: number;
  levels: Record<string, LevelProgress>;
  /** Data belajar per kata. */
  words: Record<string, WordStat>;
  totals: { games: number; correct: number; wrong: number };
  coins: number;
  badges: string[];
  rewards: Rewards;
}

function emptyLevel(): LevelProgress {
  return { stars: 0, best: 0, huntCleared: false, bossCleared: false, bossStars: 0 };
}

export function emptyProgress(): ProgressData {
  return {
    highScores: { practice: 0, time: 0, level: 0, boss: 0 },
    unlocked: 1,
    levels: {},
    words: {},
    totals: { games: 0, correct: 0, wrong: 0 },
    coins: 0,
    badges: [],
    rewards: recover(),
  };
}

export interface RecordResult {
  bossBonusXP: number;
  newHighScore: boolean;
  previousHigh: number;
  unlockedLevel: number | null;
  coinsEarned: number;
  newBadges: string[];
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
    const rawLevels = (raw.levels && typeof raw.levels === 'object' ? raw.levels : {}) as Record<string, Partial<LevelProgress>>;
    const levels: Record<string, LevelProgress> = {};
    for (const [key, v] of Object.entries(rawLevels)) {
      levels[key] = {
        stars: num(v?.stars, 0),
        best: num(v?.best, 0),
        huntCleared: typeof v?.huntCleared === 'boolean' ? v.huntCleared : num(v?.stars, 0) > 0,
        bossCleared: typeof v?.bossCleared === 'boolean' ? v.bossCleared : false,
        bossStars: num(v?.bossStars, 0),
      };
    }
    return {
      highScores: {
        practice: num(raw.highScores?.practice, 0),
        time: num(raw.highScores?.time, 0),
        level: num(raw.highScores?.level, 0),
        boss: num(raw.highScores?.boss, 0),
      },
      unlocked: Math.min(RULES.levelCount, Math.max(1, Math.floor(num(raw.unlocked, 1)))),
      levels,
      words: ProgressStore.sanitizeWords(raw.words),
      totals: {
        games: num(raw.totals?.games, 0),
        correct: num(raw.totals?.correct, 0),
        wrong: num(raw.totals?.wrong, 0),
      },
      coins: Math.max(0, Math.floor(num(raw.coins, 0))),
      rewards: recover(raw.rewards),
      badges: Array.isArray(raw.badges) ? raw.badges.filter((b): b is string => typeof b === 'string') : [],
    };
  }

  /**
   * Riwayat kata dari penyimpanan bisa saja rusak / berasal dari versi lama
   * (belum punya totalMs). Setiap angka diperiksa agar tidak pernah NaN,
   * negatif, atau tidak masuk akal (mis. correct > seen).
   */
  private static sanitizeWords(raw: unknown): Record<string, WordStat> {
    const out: Record<string, WordStat> = {};
    if (!raw || typeof raw !== 'object') return out;
    const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
    for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const s = v as Partial<WordStat>;
      const correct = n(s.correct);
      const wrong = n(s.wrong);
      const seen = Math.max(n(s.seen), correct + wrong);
      out[id] = {
        seen,
        correct: Math.min(correct, seen),
        wrong: Math.min(wrong, seen),
        last: n(s.last),
        totalMs: n(s.totalMs),
      };
    }
    return out;
  }

  get(): Readonly<ProgressData> {
    return this.data;
  }

  stat(wordId: string): WordStat | undefined {
    return this.data.words[wordId];
  }

  highScore(mode: GameMode): number {
    return this.data.highScores[mode];
  }

  isUnlocked(levelId: number): boolean {
    return levelId <= this.data.unlocked;
  }

  /**
   * Catat satu kata yang dijawab. `elapsedMs` = lama pemain berpikir
   * (dipakai untuk rata-rata waktu & bobot soal Boss berikutnya).
   */
  recordAnswer(wordId: string, correct: boolean, elapsedMs = 0, now = Date.now()): void {
    const w = (this.data.words[wordId] ??= emptyWordStat());
    practice(this.data.rewards,wordId,correct,now);
    const r=this.data.rewards;
    if (r.streak>=3 && !this.data.badges.includes('three-days')) this.data.badges.push('three-days');
    if (r.perfect>=5 && !this.data.badges.includes('five-right')) this.data.badges.push('five-right');
    w.seen += 1;
    if (correct) w.correct += 1;
    else w.wrong += 1;
    if (Number.isFinite(elapsedMs) && elapsedMs > 0) w.totalMs += Math.round(elapsedMs);
    w.last = now;
    this.save();
  }

  /** Catat hasil akhir permainan. Mengembalikan koin & lencana baru (Tahap 7). */
  recordGame(s: SessionSummary): RecordResult {
    const d = this.data;
    const previousHigh = d.highScores[s.mode];
    const newHighScore = s.score > previousHigh && s.score > 0;
    if (newHighScore) d.highScores[s.mode] = s.score;
    d.totals.games += 1;
    d.totals.correct += s.correct;
    d.totals.wrong += s.wrong;

    let unlockedLevel: number | null = null;
    let bossBonusXP = 0;
    let coinsEarned = s.correct; // 1 koin per kata benar, mode apapun

    if (s.mode === 'level' && s.levelId !== null) {
      const key = String(s.levelId);
      const prev = d.levels[key] ?? emptyLevel();
      const huntCleared = prev.huntCleared || s.won;
      d.levels[key] = { ...prev, stars: Math.max(prev.stars, s.stars), best: Math.max(prev.best, s.score), huntCleared };
      // Level BARU selesai (Vocabulary Hunt) belum membuka level berikutnya —
      // itu baru terjadi setelah Boss-nya dikalahkan (lihat di bawah).
      if (s.won && !prev.huntCleared) coinsEarned += 20;
    }

    if (s.mode === 'boss' && s.levelId !== null) {
      const key = String(s.levelId);
      const prev = d.levels[key] ?? emptyLevel();
      const bossCleared = prev.bossCleared || s.won;
      d.levels[key] = { ...prev, bossCleared, bossStars: Math.max(prev.bossStars, s.stars) };
      if (s.won) {
        if (!prev.bossCleared) bossBonusXP = 50;
        coinsEarned += 50 + (s.lives ?? 0) * 10;
        if (!prev.bossCleared && s.levelId < RULES.levelCount && d.unlocked === s.levelId) {
          d.unlocked = s.levelId + 1;
          unlockedLevel = d.unlocked;
        }
      }
    }

    d.coins += coinsEarned;
    const newBadges = this.checkBadges(s);
    this.save();
    return { bossBonusXP, newHighScore, previousHigh, unlockedLevel, coinsEarned, newBadges };
  }

  /** Cek pencapaian baru setelah satu permainan selesai. */
  private checkBadges(s: SessionSummary): string[] {
    const d = this.data;
    const earned: string[] = [];
    const award = (id: string) => {
      if (!d.badges.includes(id)) {
        d.badges.push(id);
        earned.push(id);
      }
    };
    if (s.mode === 'level' && s.won) {
      award('first-hunt');
      if (Object.values(d.levels).filter((l) => l.huntCleared).length >= RULES.levelCount) award('all-hunts');
    }
    if (s.mode === 'boss' && s.won) {
      award('first-boss');
      if ((s.lives ?? 0) >= (s.maxLives ?? 0)) award('perfect-boss');
      if (Object.values(d.levels).filter((l) => l.bossCleared).length >= RULES.levelCount) award('all-bosses');
    }
    const mastered = VOCABULARY.filter((w) => wordStatus(d.words[w.id]) === 'mastered').length;
    if (mastered >= VOCABULARY.length) award('master-100');
    return earned.filter((id) => BADGES.some((b) => b.id === id));
  }

  daily(now=Date.now()){
    const r=this.data.rewards;
    if (r.day!==today(now)) this.data.rewards=recover(r,now);
    return this.data.rewards;
  }

  private commit(next:ProgressData){
    if(!this.storage.save(ProgressStore.KEY,next))return false;
    this.data=next;
    return true;
  }

  claim(id:string,now=Date.now()){
    const r=this.daily(now), t=tasks.find(x=>x.key===id);
    if(!t||r.claimed.includes(id)||count(r,t.key)<t.goal)return false;
    return this.commit({...this.data,coins:this.data.coins+t.coins,rewards:{...r,claimed:[...r.claimed,id]}});
  }

  equip(id:string,buy=false){
    const i=items.find(x=>x.id===id),r=this.data.rewards;
    if(!i||buy===r.owned.includes(id)||(buy&&this.data.coins<i.cost))return false;
    const owned=buy?[...r.owned,id]:r.owned;
    const worn=r.worn.includes(id)?r.worn.filter(v=>v!==id):[...r.worn,id];
    return this.commit({...this.data,coins:this.data.coins-(buy?i.cost:0),rewards:{...r,owned,worn}});
  }

  backup(){
    return JSON.stringify({game:'Word Hunter',version:1,data:this.data});
  }

  restore(json:string){
    try{
      const v=JSON.parse(json),d=v.data;
      if(v.game!=='Word Hunter'||v.version!==1||!d||!Number.isInteger(d.coins)||d.coins<0||
        !Number.isInteger(d.unlocked)||d.unlocked<1||d.unlocked>10||
        !Array.isArray(d.badges)||[d.levels,d.words,d.highScores,d.totals].some(x=>!x||typeof x!=='object'||Array.isArray(x)))return false;
      if(Object.keys(d.levels).some(k=>!/^([1-9]|10)$/.test(k))||
        Object.keys(d.words).some(k=>!VOCABULARY.some(w=>w.id===k)))return false;
      const next=ProgressStore.sanitize(d);
      if(!this.storage.save('before-import',this.data))return false;
      return this.commit(next);
    }catch{return false}
  }

  undoImport(){
    const d=this.storage.load<ProgressData|null>('before-import',null);
    if(!d||!this.commit(ProgressStore.sanitize(d)))return false;
    this.storage.remove('before-import');
    return true;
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
