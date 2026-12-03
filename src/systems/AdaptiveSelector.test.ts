import { describe, expect, it } from 'vitest';
import { seededRng } from '../core/random';
import { bossQuestionCount } from '../data/bosses';
import { wordsUpTo } from '../data/vocabulary';
import { selectQuestions, wordWeight, type WordStats } from './AdaptiveSelector';
import { emptyWordStat, type WordStat } from './ProgressStore';

const NOW = 1_700_000_000_000;

const stat = (p: Partial<WordStat>): WordStat => ({ ...emptyWordStat(), last: NOW, ...p });

/** Riwayat "sudah dikuasai": sering benar, cepat, baru saja diulang. */
const mastered = (): WordStat => stat({ seen: 10, correct: 10, wrong: 0, totalMs: 10 * 1500 });
/** Riwayat "sulit": sering salah. */
const hard = (): WordStat => stat({ seen: 10, correct: 2, wrong: 8, totalMs: 10 * 8000 });

describe('wordWeight', () => {
  it('kata sulit berbobot lebih besar daripada kata yang sudah dikuasai', () => {
    expect(wordWeight(hard(), NOW)).toBeGreaterThan(wordWeight(mastered(), NOW));
  });

  it('kata yang belum pernah muncul berbobot tinggi', () => {
    expect(wordWeight(undefined, NOW)).toBeGreaterThan(wordWeight(mastered(), NOW));
  });

  it('jawaban lambat menambah bobot dibanding jawaban cepat', () => {
    const cepat = stat({ seen: 4, correct: 4, totalMs: 4 * 1000 });
    const lambat = stat({ seen: 4, correct: 4, totalMs: 4 * 9000 });
    expect(wordWeight(lambat, NOW)).toBeGreaterThan(wordWeight(cepat, NOW));
  });

  it('kata yang lama tidak diulang menambah bobot', () => {
    const baru = stat({ seen: 4, correct: 3, wrong: 1, totalMs: 4 * 2000, last: NOW });
    const lama = { ...baru, last: NOW - 30 * 86_400_000 };
    expect(wordWeight(lama, NOW)).toBeGreaterThan(wordWeight(baru, NOW));
  });

  it('kata yang sudah dikuasai tetap punya bobot di atas nol', () => {
    expect(wordWeight(mastered(), NOW)).toBeGreaterThan(0);
  });
});

describe('selectQuestions', () => {
  it('jumlah soal sesuai tabel & tidak ada kata yang diulang dalam satu pertandingan', () => {
    for (let lv = 1; lv <= 10; lv++) {
      const pool = wordsUpTo(lv);
      const count = bossQuestionCount(lv);
      const picked = selectQuestions(pool, count, {}, seededRng(lv * 13), NOW);
      expect(picked, `level ${lv}`).toHaveLength(count);
      expect(new Set(picked.map((w) => w.id)).size, `level ${lv} unik`).toBe(count);
    }
  });

  it('hanya memakai kosakata dari level yang sudah dipelajari', () => {
    for (let lv = 1; lv <= 10; lv++) {
      const picked = selectQuestions(wordsUpTo(lv), bossQuestionCount(lv), {}, seededRng(lv), NOW);
      for (const w of picked) expect(w.level, `level ${lv}`).toBeLessThanOrEqual(lv);
    }
  });

  it('setiap level yang sudah dipelajari tetap terwakili', () => {
    for (let lv = 2; lv <= 10; lv++) {
      const picked = selectQuestions(wordsUpTo(lv), bossQuestionCount(lv), {}, seededRng(lv * 7), NOW);
      const levels = new Set(picked.map((w) => w.level));
      for (let i = 1; i <= lv; i++) expect(levels.has(i), `boss ${lv} harus memuat kata level ${i}`).toBe(true);
    }
  });

  it('kata sulit lebih sering terpilih daripada kata yang sudah dikuasai', () => {
    const pool = wordsUpTo(5);
    const stats: Record<string, WordStat> = {};
    // Separuh pertama tiap level "sulit", separuh kedua "sudah dikuasai".
    pool.forEach((w, i) => (stats[w.id] = i % 2 === 0 ? hard() : mastered()));
    const hardIds = new Set(pool.filter((_, i) => i % 2 === 0).map((w) => w.id));

    let hardPicks = 0;
    let easyPicks = 0;
    for (let run = 0; run < 40; run++) {
      for (const w of selectQuestions(pool, 30, stats, seededRng(run + 1), NOW)) {
        if (hardIds.has(w.id)) hardPicks++;
        else easyPicks++;
      }
    }
    expect(hardPicks).toBeGreaterThan(easyPicks * 1.3);
    // ...tapi kata yang sudah dikuasai TIDAK boleh hilang sama sekali.
    expect(easyPicks).toBeGreaterThan(0);
  });

  it('tidak pernah meminta lebih banyak daripada kosakata yang tersedia', () => {
    const pool = wordsUpTo(1);
    expect(selectQuestions(pool, 999, {}, seededRng(3), NOW)).toHaveLength(pool.length);
    expect(selectQuestions(pool, 0, {}, seededRng(3), NOW)).toHaveLength(0);
  });

  it('riwayat kosong / rusak tetap menghasilkan soal yang sah', () => {
    const broken = { 'tidak-ada': undefined } as WordStats;
    const picked = selectQuestions(wordsUpTo(3), 20, broken, seededRng(5), NOW);
    expect(picked).toHaveLength(20);
    expect(picked.every((w) => typeof w.english === 'string')).toBe(true);
  });
});
