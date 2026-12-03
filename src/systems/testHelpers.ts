import type { GameSession } from './GameSession';

/** Untuk tes: pilih jawaban benar. */
export const answerRight = (s: GameSession) => s.choose(s.current.id);

/** Untuk tes: pilih jawaban salah (pengecoh pertama yang belum dipakai). */
export const answerWrong = (s: GameSession, nth = 0) =>
  s.choose(s.choices.filter((c) => c.id !== s.current.id)[nth].id);
