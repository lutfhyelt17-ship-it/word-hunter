import { SELECTION_WEIGHTS as W } from '../config/GameConfig';
import type { Rng } from '../core/random';
import type { VocabEntry } from '../data/vocabulary';
import { wordAvgMs, wordStatus, type WordStat } from './ProgressStore';

/** Riwayat belajar seluruh kata (dari ProgressStore). */
export type WordStats = Readonly<Record<string, WordStat | undefined>>;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Bobot satu kata: semakin besar, semakin besar peluangnya ditanyakan.
 *
 * Yang menaikkan bobot:
 * - belum pernah muncul sama sekali,
 * - sering dijawab salah,
 * - butuh waktu lama untuk dijawab,
 * - sudah lama tidak diulang.
 *
 * Kata yang sudah dikuasai bobotnya dikecilkan (tidak dihilangkan) supaya
 * tetap sesekali muncul agar pemain tidak melupakannya.
 */
export function wordWeight(stat: WordStat | undefined, now = Date.now()): number {
  if (!stat || stat.seen === 0) return W.base + W.unseen;

  let weight = W.base;
  weight += (stat.wrong / stat.seen) * W.wrongRate;

  const avg = wordAvgMs(stat);
  if (avg > 0) weight += clamp01((avg - W.fastMs) / (W.slowMs - W.fastMs)) * W.slow;

  if (stat.last > 0) {
    const days = (now - stat.last) / 86_400_000;
    weight += clamp01(days / W.staleDays) * W.stale;
  }

  if (wordStatus(stat) === 'mastered') weight *= W.masteredFactor;
  return Math.max(W.min, weight);
}

/** Ambil `count` kata berbeda dari `items`, peluangnya sebanding dengan bobot. */
function weightedSample(items: readonly VocabEntry[], count: number, stats: WordStats, rng: Rng, now: number): VocabEntry[] {
  const pool = [...items];
  const weights = pool.map((w) => wordWeight(stats[w.id], now));
  const picked: VocabEntry[] = [];
  const take = Math.min(count, pool.length);

  for (let n = 0; n < take; n++) {
    let total = 0;
    for (const w of weights) total += w;
    // Semua bobot nol seharusnya mustahil (ada W.min), tapi jaga-jaga.
    let r = (total > 0 ? rng() * total : rng() * pool.length) || 0;
    let idx = pool.length - 1;
    for (let i = 0; i < pool.length; i++) {
      r -= total > 0 ? weights[i] : 1;
      if (r <= 0) {
        idx = i;
        break;
      }
    }
    picked.push(pool[idx]);
    pool.splice(idx, 1);
    weights.splice(idx, 1);
  }
  return picked;
}

/**
 * Pilih soal untuk satu pertandingan Boss.
 *
 * Aturan yang dijamin:
 * 1. Tidak ada kata yang muncul dua kali.
 * 2. Semua level yang sudah dipelajari terwakili (bukan hanya level terakhir).
 * 3. Di dalam tiap level, kata sulit lebih sering terpilih (lihat wordWeight),
 *    tetapi kata yang sudah dikuasai tetap punya peluang.
 *
 * Jatah per level dibagi rata lebih dulu, lalu sisanya diberikan kepada
 * level yang kata-katanya paling perlu diulang (bobot total terbesar).
 */
export function selectQuestions(
  pool: readonly VocabEntry[],
  count: number,
  stats: WordStats,
  rng: Rng,
  now = Date.now(),
): VocabEntry[] {
  const want = Math.min(Math.max(0, Math.floor(count)), pool.length);
  if (want === 0) return [];

  const byLevel = new Map<number, VocabEntry[]>();
  for (const w of pool) {
    const list = byLevel.get(w.level);
    if (list) list.push(w);
    else byLevel.set(w.level, [w]);
  }
  const levels = [...byLevel.keys()].sort((a, b) => a - b);

  // Jatah dasar: dibagi rata ke semua level, dibatasi jumlah kata level itu.
  const quota = new Map<number, number>();
  let assigned = 0;
  for (const lv of levels) {
    const q = Math.min(Math.floor(want / levels.length), byLevel.get(lv)!.length);
    quota.set(lv, q);
    assigned += q;
  }

  // Sisa jatah → level yang paling perlu diulang lebih dulu.
  const need = levels
    .map((lv) => ({
      lv,
      weight: byLevel.get(lv)!.reduce((sum, w) => sum + wordWeight(stats[w.id], now), 0),
    }))
    .sort((a, b) => b.weight - a.weight);
  let guard = want * 2;
  while (assigned < want && guard-- > 0) {
    let progressed = false;
    for (const { lv } of need) {
      if (assigned >= want) break;
      const q = quota.get(lv)!;
      if (q < byLevel.get(lv)!.length) {
        quota.set(lv, q + 1);
        assigned++;
        progressed = true;
      }
    }
    if (!progressed) break;
  }

  const questions: VocabEntry[] = [];
  for (const lv of levels) questions.push(...weightedSample(byLevel.get(lv)!, quota.get(lv)!, stats, rng, now));

  // Acak urutan tampil agar soal tidak selalu dari level 1 ke level terakhir.
  for (let i = questions.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }
  return questions;
}
