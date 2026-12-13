import { describe, expect, it } from 'vitest';
import { VOCABULARY } from '../data/vocabulary';
import { allowedDistance, editDistance, matchSpoken } from './SpeechMatcher';

const word = (id: string) => VOCABULARY.find((v) => v.id === id)!;
const others = new Set(VOCABULARY.map((v) => v.english));

describe('SpeechMatcher', () => {
  it('menerima ucapan yang sama persis (besar/kecil diabaikan)', () => {
    expect(matchSpoken(word('cat'), ['Cat']).correct).toBe(true);
    expect(matchSpoken(word('cat'), ['cat.']).kind).toBe('exact');
  });
  it('memeriksa semua alternatif dari browser', () => {
    expect(matchSpoken(word('dog'), ['dock', 'dug', 'dog'], others).correct).toBe(true);
  });
  it('menerima kalimat yang mengandung kata itu', () => {
    const r = matchSpoken(word('apple'), ['it is an apple']);
    expect(r.correct).toBe(true);
    expect(r.kind).toBe('phrase');
  });
  it('menerima jamak, variasi jawaban, dan kata senada', () => {
    expect(matchSpoken(word('rabbit'), ['bunny']).correct).toBe(true);
    expect(matchSpoken(word('banana'), ['bananas']).kind).toBe('plural');
    expect(matchSpoken(word('eye'), ['I']).kind).toBe('homophone');
  });
  it('menerima salah dengar satu huruf untuk kata panjang', () => {
    expect(matchSpoken(word('elephant'), ['elefant'], others).correct).toBe(true);
    expect(matchSpoken(word('banana'), ['banena'], others).correct).toBe(true);
  });
  it('kata pendek harus tepat; kata lain yang berbeda ditolak', () => {
    expect(matchSpoken(word('cat'), ['cap'], others).correct).toBe(false);
    expect(matchSpoken(word('cat'), ['dog'], others).correct).toBe(false);
  });
  it('menolak kata lain yang valid di kurikulum walau mirip', () => {
    expect(matchSpoken(word('chair'), ['hair'], others).correct).toBe(false);
    expect(matchSpoken(word('grandfather'), ['grandmother'], others).correct).toBe(false);
    expect(matchSpoken(word('train'), ['rain'], others).correct).toBe(false);
    expect(matchSpoken(word('horse'), ['hose'], others).correct).toBe(true); // bukan kata kurikulum → salah dengar
  });
  it('kosong / hanya tanda baca = salah', () => {
    expect(matchSpoken(word('cat'), [], others).correct).toBe(false);
    expect(matchSpoken(word('cat'), ['', '  ', '...']).correct).toBe(false);
  });
  it('editDistance & allowedDistance', () => {
    expect(editDistance('kitten', 'sitting')).toBe(3);
    expect(editDistance('cat', 'cat')).toBe(0);
    expect(allowedDistance(3)).toBe(0);
    expect(allowedDistance(5)).toBe(1);
    expect(allowedDistance(9)).toBe(2);
  });
  it('setiap kata kurikulum diterima bila diucapkan tepat', () => {
    for (const v of VOCABULARY) expect(matchSpoken(v, [v.english], others).correct, v.id).toBe(true);
  });
});
