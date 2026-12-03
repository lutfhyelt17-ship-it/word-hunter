import { describe, expect, it } from 'vitest';
import { MemoryStore, SaveStorage } from '../core/Storage';
import { seededRng } from '../core/random';
import { VOCABULARY } from '../data/vocabulary';
import { configFor, GameSession } from './GameSession';
import { ProgressStore } from './ProgressStore';
import { answerRight, answerWrong } from './testHelpers';

function clearLevel(levelId: number, wrongs = 0) {
  const s = new GameSession(configFor('level', levelId), VOCABULARY, seededRng(5));
  for (let i = 0; i < wrongs; i++) {
    answerWrong(s);
    s.next();
  }
  while (!s.isOver) {
    answerRight(s);
    if (!s.isOver) s.next();
  }
  return s.summary();
}

function clearBoss(levelId: number, wrongs = 0, seed = 5) {
  const s = new GameSession(configFor('boss', levelId), VOCABULARY, seededRng(seed));
  for (let i = 0; i < wrongs; i++) {
    answerWrong(s);
    if (!s.isOver) s.next();
  }
  while (!s.isOver) {
    answerRight(s);
    if (!s.isOver) s.next();
  }
  return s.summary();
}

describe('ProgressStore', () => {
  it('Vocabulary Hunt selesai BELUM membuka level berikutnya — baru terbuka setelah Boss dikalahkan', () => {
    const mem = new MemoryStore();
    const p = new ProgressStore(new SaveStorage(mem));
    expect(p.isUnlocked(2)).toBe(false);
    const huntResult = p.recordGame(clearLevel(1, 1));
    expect(huntResult.unlockedLevel).toBeNull();
    expect(huntResult.newHighScore).toBe(true);
    expect(p.get().levels['1'].stars).toBe(2);
    expect(p.isUnlocked(2)).toBe(false);

    const bossResult = p.recordGame(clearBoss(1));
    expect(bossResult.unlockedLevel).toBe(2);
    expect(p.get().levels['1'].bossCleared).toBe(true);

    // Data tetap ada setelah "membuka game lagi".
    const again = new ProgressStore(new SaveStorage(mem));
    expect(again.isUnlocked(2)).toBe(true);
  });

  it('bintang terbaik tidak turun', () => {
    const p = new ProgressStore(new SaveStorage(new MemoryStore()));
    p.recordGame(clearLevel(1, 0));
    p.recordGame(clearLevel(1, 2));
    expect(p.get().levels['1'].stars).toBe(3);
  });

  it('kalah tidak membuka level', () => {
    const p = new ProgressStore(new SaveStorage(new MemoryStore()));
    const s = new GameSession(configFor('level', 1), VOCABULARY, seededRng(1));
    for (let i = 0; i < 3; i++) {
      answerWrong(s);
      s.next();
    }
    expect(p.recordGame(s.summary()).unlockedLevel).toBeNull();
    expect(p.isUnlocked(2)).toBe(false);
  });

  it('statistik per kata', () => {
    const p = new ProgressStore(new SaveStorage(new MemoryStore()));
    p.recordAnswer('cat', true);
    p.recordAnswer('cat', false);
    expect(p.get().words.cat).toMatchObject({ seen: 2, correct: 1, wrong: 1 });
  });

  it('data rusak tidak membuat error', () => {
    const mem = new MemoryStore();
    mem.setItem('wordhunter:progress', '{"v":1,"data":{"unlocked":"abc","highScores":null}}');
    const p = new ProgressStore(new SaveStorage(mem));
    expect(p.get().unlocked).toBe(1);
    expect(p.highScore('time')).toBe(0);
  });
});
