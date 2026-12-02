import { describe, expect, it } from 'vitest';
import { MemoryStore, SaveStorage } from './Storage';

describe('SaveStorage', () => {
  it('menyimpan dan membaca data', () => {
    const s = new SaveStorage(new MemoryStore());
    s.save('highScore', { time: 350 });
    expect(s.load('highScore', { time: 0 })).toEqual({ time: 350 });
  });

  it('memakai nilai awal bila data belum ada', () => {
    const s = new SaveStorage(new MemoryStore());
    expect(s.load('missing', 42)).toBe(42);
  });

  it('memakai nilai awal bila data rusak', () => {
    const mem = new MemoryStore();
    mem.setItem('wordhunter:broken', '{not json');
    expect(new SaveStorage(mem).load('broken', 'ok')).toBe('ok');
  });

  it('tidak crash bila penyimpanan menolak menulis', () => {
    const failing = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceeded');
      },
      removeItem: () => {},
    };
    expect(new SaveStorage(failing).save('x', 1)).toBe(false);
  });
});
