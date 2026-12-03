import { describe, expect, it } from 'vitest';
import { BOSS } from '../config/GameConfig';
import { seededRng } from '../core/random';
import { VOCABULARY, wordsUpTo } from '../data/vocabulary';
import type { WordStat } from './ProgressStore';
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

describe('Boss Battle', () => {
  const makeBoss = (level: number, seed = 1, practice = false) =>
    new GameSession(configFor('boss', level, { practice }), VOCABULARY, seededRng(seed));

  it('jumlah soal mengikuti tabel BOSS.questions, HP Boss = jumlah soal', () => {
    expect(BOSS.questions).toEqual([10, 15, 20, 25, 30, 35, 40, 45, 50, 50]);
    for (let level = 1; level <= 10; level++) {
      const expected = BOSS.questions[level - 1];
      const st = makeBoss(level, level * 3 + 1).state();
      expect(st.bossMaxHp, `level ${level}`).toBe(expected);
      expect(st.bossHp, `level ${level}`).toBe(expected);
      expect(st.questionTotal, `level ${level}`).toBe(expected);
    }
  });

  it('soal hanya dari kosakata Level 1..N dan tiap kata tepat sekali', () => {
    for (const level of [1, 3, 10]) {
      const s = makeBoss(level, level * 3 + 1);
      const seenIds = new Set<string>();
      while (!s.isOver) {
        expect(s.current.level, `boss ${level}`).toBeLessThanOrEqual(level);
        seenIds.add(s.current.id);
        answerRight(s);
        if (!s.isOver) s.next();
      }
      // Bisa KURANG dari total soal karena Critical Hit mempercepat kemenangan.
      expect(seenIds.size, `level ${level}`).toBeLessThanOrEqual(BOSS.questions[level - 1]);
      expect(s.summary()).toMatchObject({ reason: 'cleared', won: true, bossHp: 0 });
    }
  });

  it('progres soal berjalan 1/N, 2/N, ... dan waktu menjawab tercatat', () => {
    const s = makeBoss(2, 11);
    expect(s.state()).toMatchObject({ questionNo: 1, questionTotal: 15 });
    s.tick(2); // pemain berpikir 2 detik
    const o = answerRight(s);
    expect(o.elapsedMs).toBe(2000);
    s.next();
    expect(s.state().questionNo).toBe(2);
    s.tick(4);
    answerRight(s);
    expect(s.state().avgAnswerMs).toBe(3000); // rata-rata 2 dtk & 4 dtk
  });

  it('kata yang masih sulit lebih sering muncul (riwayat belajar dipakai)', () => {
    const pool = wordsUpTo(3);
    const stats: Record<string, WordStat> = {};
    pool.forEach((w, i) => {
      stats[w.id] =
        i % 2 === 0
          ? { seen: 10, correct: 1, wrong: 9, last: 1, totalMs: 80_000 } // sulit
          : { seen: 10, correct: 10, wrong: 0, last: 1, totalMs: 12_000 }; // dikuasai
    });
    const hardIds = new Set(pool.filter((_, i) => i % 2 === 0).map((w) => w.id));
    let hard = 0;
    let easy = 0;
    for (let run = 0; run < 20; run++) {
      const s = new GameSession(configFor('boss', 3), VOCABULARY, seededRng(run + 1), { stats, now: 1 });
      while (!s.isOver) {
        if (hardIds.has(s.current.id)) hard++;
        else easy++;
        answerRight(s);
        if (!s.isOver) s.next();
      }
    }
    expect(hard).toBeGreaterThan(easy);
    expect(easy).toBeGreaterThan(0); // kata yang dikuasai tetap diulang
  });

  it('Critical Hit: setelah 3 benar berturut-turut, pukulan berikutnya -2 HP', () => {
    const s = makeBoss(1, 7);
    const hp0 = s.state().bossHp!;
    const o1 = answerRight(s); s.next();
    const o2 = answerRight(s); s.next();
    expect(o1.crit).toBeFalsy();
    expect(o2.crit).toBeFalsy();
    expect(s.state().bossHp).toBe(hp0 - 2);
    const o3 = answerRight(s);
    expect(o3.crit).toBe(true);
    expect(s.state().bossHp).toBe(hp0 - 4); // -1, -1, lalu -2 (crit)
  });

  it('Jawaban salah mereset streak crit & mengurangi nyawa, tapi TIDAK mengurangi HP Boss', () => {
    const s = makeBoss(1, 2);
    const hp0 = s.state().bossHp!;
    answerWrong(s);
    expect(s.state().bossHp).toBe(hp0);
    expect(s.state().lives).toBe(BOSS.lives - 1);
  });

  it('3 kali salah = kalah (nyawa habis), Boss tidak terkalahkan', () => {
    const s = makeBoss(2, 3);
    answerWrong(s); if (!s.isOver) s.next();
    answerWrong(s); if (!s.isOver) s.next();
    const o = answerWrong(s);
    expect(o.ended).toBe('lives');
    expect(s.summary()).toMatchObject({ reason: 'lives', won: false });
  });

  it('Tiap kata hanya ditanyakan SEKALI, baik dijawab benar maupun salah', () => {
    const s = makeBoss(2, 9);
    const askedIds: string[] = [];
    let i = 0;
    while (!s.isOver) {
      askedIds.push(s.current.id);
      if (i % 3 === 0) answerWrong(s); else answerRight(s);
      i++;
      if (!s.isOver) s.next();
    }
    expect(new Set(askedIds).size).toBe(askedIds.length);
  });

  it('Practice Boss: tanpa batas waktu per soal, timeoutCheck selalu null', () => {
    const s = makeBoss(1, 4, true);
    expect(s.state().questionTimeLimit).toBeNull();
    s.tick(999);
    expect(s.timeoutCheck()).toBeNull();
  });

  it('Boss normal: waktu soal habis dihitung SALAH otomatis (timeoutCheck)', () => {
    const s = makeBoss(1, 4, false);
    const limit = s.state().questionTimeLimit!;
    expect(limit).toBeGreaterThan(0);
    s.tick(limit + 1);
    const outcome = s.timeoutCheck();
    expect(outcome?.correct).toBe(false);
    expect(outcome?.lostLife).toBe(true);
    expect(s.state().lives).toBe(BOSS.lives - 1);
    // Sudah ditangani sekali; tidak boleh dobel sebelum next().
    expect(s.timeoutCheck()).toBeNull();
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
