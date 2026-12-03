import type { VocabEntry } from '../data/vocabulary';

/**
 * Merapikan jawaban sebelum dibandingkan:
 * - huruf besar/kecil diabaikan ("CAT" = "cat"),
 * - spasi di awal/akhir dibuang, spasi ganda di tengah jadi satu,
 * - karakter tak terlihat & variasi tanda kutip (keyboard HP) disamakan.
 */
export function normalizeAnswer(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[​-‍⁠﻿]/g, '')
    .replace(/[‘’ʼ`´]/g, "'")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Jawaban BENAR hanya jika sama persis (setelah dirapikan) dengan jawaban
 * utama atau salah satu variasi yang terdaftar. Jawaban yang "mirip"
 * (salah ketik satu huruf, dll.) tetap SALAH.
 */
export function isCorrectAnswer(entry: VocabEntry, input: string): boolean {
  const answer = normalizeAnswer(input);
  if (answer === '') return false;
  return entry.accepted.some((a) => normalizeAnswer(a) === answer);
}
