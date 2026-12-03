import { describe, expect, it } from 'vitest';
import { seededRng } from '../core/random';
import { VOCABULARY } from '../data/vocabulary';
import { configFor, GameSession } from './GameSession';
import { LEVELS } from './Levels';
import { filterWords } from './WordPicker';
import { streakBonus } from './ScoreSystem';
import { answerRight, answerWrong } from './testHelpers';

const make = (mode: 'practice' | 'time' | 'level', level = 1, seed = 42) =>
  new GameSession(configFor(mode, level), VOCABULARY, seededRng(seed));

describe('skor & streak', () => {
  it('bonus beruntun', () => {
    expect([1, 2, 3, 4, 5, 6, 10].map(streakBonus)).toEqual([0, 0, 5, 10, 15, 20, 20]);
  });

  it('benar = +10, beruntun menambah bonus, salah mereset streak', () => {
    const s = make('time');
    const pts: number[] = [];
    for (let i = 0; i < 4; i++) {
      pts.push(answerRight(s).points);
      s.next();
    }
    expect(pts).toEqual([10, 10, 15, 20]);
    answerWrong(s);
    expect(s.state().streak).toBe(0);
    expect(s.state()).toMatchObject({ score: 55, correct: 4, wrong: 1, bestStreak: 4, accuracy: 80 });
  });

  it('jawaban salah: target (kata) tidak berganti sebelum next()', () => {
    const s = make('time');
    const w = s.current;
    expect(answerWrong(s).correct).toBe(false);
    expect(s.current.id).toBe(w.id);
  });

  it('sentuhan ganda tidak dihitung dua kali', () => {
    const s = make('time');
    const id = s.current.id;
    expect(s.choose(id).accepted).toBe(true);
    expect(s.choose(id).accepted).toBe(false);
    expect(s.state()).toMatchObject({ correct: 1, score: 10 });
  });

  it('jawaban salah di mode bernyawa: soal ditutup (tidak bisa menebak lagi)', () => {
    const s = make('time');
    answerWrong(s, 0);
    expect(answerWrong(s, 1).accepted).toBe(false);
    expect(answerRight(s).accepted).toBe(false);
    expect(s.state()).toMatchObject({ wrong: 1, lives: 2 });
  });

  it('pilihan yang bukan bagian dari soal ditolak', () => {
    const s = make('time');
    expect(s.choose('tidak-ada').accepted).toBe(false);
  });
});

describe('pilihan jawaban', () => {
  it('selalu 4 pilihan unik dan hanya 1 yang benar', () => {
    const s = make('practice');
    for (let i = 0; i < 200; i++) {
      const ids = s.choices.map((c) => c.id);
      expect(ids).toHaveLength(4);
      expect(new Set(ids).size).toBe(4);
      expect(ids.filter((id) => id === s.current.id)).toHaveLength(1);
      const answers = s.choices.map((c) => c.english);
      expect(new Set(answers).size).toBe(4);
      answerRight(s);
      s.next();
    }
  });

  it('posisi jawaban benar tersebar ke semua posisi', () => {
    const s = make('practice');
    const count = [0, 0, 0, 0];
    for (let i = 0; i < 400; i++) {
      count[s.choices.findIndex((c) => c.id === s.current.id)]++;
      answerRight(s);
      s.next();
    }
    for (const c of count) expect(c).toBeGreaterThan(60);
  });
});

describe('mode', () => {
  it('Practice: tanpa timer, nyawa tetap, boleh mencoba lagi & skip', () => {
    const s = make('practice');
    const w = s.current;
    expect(answerWrong(s, 0).lostLife).toBe(false);
    expect(answerWrong(s, 0).accepted).toBe(false); // pilihan salah yang sama
    expect(answerWrong(s, 1).accepted).toBe(true);
    expect(answerRight(s).correct).toBe(true);
    expect(s.current.id).toBe(w.id);
    s.next();
    expect(s.tick(1000)).toBeNull();
    expect(s.state().lives).toBeNull();
    const before = s.current.id;
    expect(s.skip()?.id).not.toBe(before);
    expect(s.isOver).toBe(false);
  });

  it('Time Challenge: 60 detik lalu selesai', () => {
    const s = make('time');
    expect(s.state().timeLeft).toBe(60);
    expect(s.tick(59.5)).toBeNull();
    expect(s.tick(1)).toBe('time');
    expect(s.state().timeLeft).toBe(0);
    expect(s.skip()).toBeNull();
  });

  it('3 kali salah = nyawa habis', () => {
    const s = make('time');
    answerWrong(s);
    s.next();
    answerWrong(s);
    s.next();
    const o = answerWrong(s);
    expect(o.ended).toBe('lives');
    expect(s.summary().reason).toBe('lives');
    expect(s.summary().missed.length).toBeGreaterThanOrEqual(1);
  });

  it('Level: menang setelah 10 kata tercapai, bintang = nyawa tersisa', () => {
    const s = make('level', 1);
    answerWrong(s);
    s.next();
    let o;
    do {
      o = answerRight(s);
      expect(o.correct).toBe(true);
      if (!o.ended) s.next();
    } while (!o.ended);
    expect(s.summary()).toMatchObject({ reason: 'cleared', won: true, stars: 2, lives: 2 });
  });

  it('Level 1 hanya memakai 10 kata dari kategori animals', () => {
    const s = make('level', 1);
    const seenIds = new Set<string>();
    for (let i = 0; i < 25; i++) {
      expect(s.current.category).toBe('animals');
      seenIds.add(s.current.id);
      answerRight(s);
      if (!s.isOver) s.next();
    }
    expect(seenIds.size).toBeLessThanOrEqual(10);
  });

  it('setiap level menguasai tepat 10 kata barunya (Vocabulary Hunt)', () => {
    for (let lv = 1; lv <= 10; lv++) {
      const s = make('level', lv, lv * 7 + 1);
      const words = new Set<string>();
      while (!s.isOver) {
        words.add(s.current.id);
        const o = answerRight(s);
        expect(o.correct).toBe(true);
        if (!s.isOver) s.next();
      }
      expect(words.size, `level ${lv}`).toBe(10);
      expect(s.summary()).toMatchObject({ reason: 'cleared', won: true });
    }
  });

  it('Vocabulary Hunt tidak berbatas waktu (Boss baru punya timer)', () => {
    const s = make('level', 3);
    expect(s.state().timeLeft).toBeNull();
    expect(s.tick(99999)).toBeNull();
  });
});

describe('10 level', () => {
  it('ada 10 level, masing-masing TEPAT 10 kosakata & 1 kategori', () => {
    expect(LEVELS).toHaveLength(10);
    for (let i = 0; i < LEVELS.length; i++) {
      const L = LEVELS[i];
      expect(L.id).toBe(i + 1);
      expect(L.goal).toBe(10);
      expect(L.timeLimit).toBeNull();
      expect(filterWords(VOCABULARY, { categories: [L.category] }).length, `level ${L.id}`).toBe(10);
    }
  });
});
