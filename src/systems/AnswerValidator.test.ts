import { describe, expect, it } from 'vitest';
import { getEntry } from '../data/vocabulary';
import { isCorrectAnswer, normalizeAnswer } from './AnswerValidator';

const cat = getEntry('cat')!;
const bike = getEntry('bicycle')!;
const ice = getEntry('icecream')!;
const bath = getEntry('bathe')!;

describe('AnswerValidator', () => {
  it('mengabaikan huruf besar/kecil', () => {
    expect(isCorrectAnswer(cat, 'CAT')).toBe(true);
    expect(isCorrectAnswer(cat, 'Cat')).toBe(true);
  });
  it('membuang spasi di awal & akhir', () => {
    expect(isCorrectAnswer(cat, '   cat  ')).toBe(true);
    expect(isCorrectAnswer(ice, '  Ice   Cream ')).toBe(true);
  });
  it('menerima variasi yang terdaftar', () => {
    expect(isCorrectAnswer(bike, 'bike')).toBe(true);
    expect(isCorrectAnswer(bike, 'BICYCLE')).toBe(true);
    expect(isCorrectAnswer(bath, 'take a shower')).toBe(true);
    expect(isCorrectAnswer(getEntry('tooth')!, 'teeth')).toBe(true);
  });
  it('menolak jawaban yang hanya mirip', () => {
    expect(isCorrectAnswer(cat, 'cats')).toBe(false);
    expect(isCorrectAnswer(cat, 'kat')).toBe(false);
    expect(isCorrectAnswer(cat, 'ca t')).toBe(false);
    expect(isCorrectAnswer(bike, 'bicycl')).toBe(false);
    expect(isCorrectAnswer(ice, 'ice-cream')).toBe(false);
    expect(isCorrectAnswer(cat, 'kucing')).toBe(false);
  });
  it('jawaban kosong selalu salah', () => {
    expect(isCorrectAnswer(cat, '')).toBe(false);
    expect(isCorrectAnswer(cat, '   ')).toBe(false);
  });
  it('merapikan karakter khusus keyboard HP', () => {
    expect(normalizeAnswer('​cat﻿')).toBe('cat');
    expect(normalizeAnswer('Ｃａｔ')).toBe('cat'); // huruf lebar
    expect(normalizeAnswer('it’s')).toBe("it's");
  });
});
