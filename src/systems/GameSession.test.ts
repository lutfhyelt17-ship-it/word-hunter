import { describe, expect, it } from 'vitest';
import { seededRng } from '../core/random';
import { VOCABULARY } from '../data/vocabulary';
import { configFor, GameSession } from './GameSession';
import { LEVELS } from './Levels';
import { filterWords } from './WordPicker';
import { streakBonus } from './ScoreSystem';

const make = (mode: 'practice' | 'time' | 'level', level = 1) =>
  new GameSession(configFor(mode, level), VOCABULARY, seededRng(42));

describe('skor & streak', () => {
  it('bonus beruntun', () => {
    expect([1, 2, 3, 4, 5, 6, 10].map(streakBonus)).toEqual([0, 0, 5, 10, 15, 20, 20]);
  });

  it('benar = +10, beruntun menambah bonus, salah mereset streak', () => {
    const s = make('time');
    const pts: number[] = [];
    for (let i = 0; i < 4; i++) {
      pts.push(s.submit(s.current.english).points);
      s.next();
    }
    expect(pts).toEqual([10, 10, 15, 20]);
    s.submit('zzz');
    expect(s.state().streak).toBe(0);
    expect(s.state()).toMatchObject({ score: 55, correct: 4, wrong: 1, bestStreak: 4, accuracy: 80 });
  });

  it('jawaban salah: kata tetap sama', () => {
    const s = make('time');
    const w = s.current;
    expect(s.submit('salah').correct).toBe(false);
    expect(s.current.id).toBe(w.id);
  });

  it('tidak bisa menjawab dua kali sebelum next()', () => {
    const s = make('time');
    s.submit(s.current.english);
    expect(s.submit(s.current.english).points).toBe(0);
    expect(s.state().correct).toBe(1);
  });
});

describe('mode', () => {
  it('Practice: tanpa timer, nyawa tidak berkurang, boleh skip', () => {
    const s = make('practice');
    for (let i = 0; i < 10; i++) expect(s.submit('x').lostLife).toBe(false);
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
    s.submit('a');
    s.submit('b');
    const o = s.submit('c');
    expect(o.ended).toBe('lives');
    expect(s.summary().reason).toBe('lives');
    expect(s.summary().missed).toHaveLength(1);
  });

  it('Level: menang setelah target tercapai, bintang = nyawa tersisa', () => {
    const s = make('level', 1);
    s.submit('salah');
    for (let i = 0; i < 5; i++) {
      const o = s.submit(s.current.english);
      expect(o.correct).toBe(true);
      if (!o.ended) s.next();
    }
    const sum = s.summary();
    expect(sum).toMatchObject({ reason: 'cleared', won: true, stars: 2, lives: 2 });
  });

  it('Level 1 hanya memakai kata mudah dari kategorinya', () => {
    const s = make('level', 1);
    for (let i = 0; i < 30; i++) {
      expect(['animals', 'fruits', 'nature']).toContain(s.current.category);
      expect(s.current.difficulty).toBe(1);
      s.submit(s.current.english);
      s.next();
    }
  });
});

describe('10 level', () => {
  it('ada 10 level dengan target makin tinggi & cukup kata', () => {
    expect(LEVELS).toHaveLength(10);
    for (let i = 0; i < LEVELS.length; i++) {
      const L = LEVELS[i];
      expect(L.id).toBe(i + 1);
      if (i > 0) expect(L.goal).toBeGreaterThanOrEqual(LEVELS[i - 1].goal);
      expect(filterWords(VOCABULARY, L).length, `level ${L.id}`).toBeGreaterThanOrEqual(L.goal);
    }
  });
});
