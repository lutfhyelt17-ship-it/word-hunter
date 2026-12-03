import { RULES } from '../config/GameConfig';

/** Bonus beruntun: makin banyak benar berturut-turut, makin besar bonusnya. */
export function streakBonus(streak: number): number {
  if (streak < 3) return 0;
  return Math.min(20, (streak - 2) * 5);
}

export interface ScoreGain {
  points: number;
  base: number;
  bonus: number;
  streak: number;
}

/** Menghitung skor, streak, jumlah benar/salah, dan akurasi. */
export class ScoreSystem {
  score = 0;
  correct = 0;
  wrong = 0;
  streak = 0;
  bestStreak = 0;

  addCorrect(): ScoreGain {
    this.correct += 1;
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const base = RULES.pointsPerCorrect;
    const bonus = streakBonus(this.streak);
    this.score += base + bonus;
    return { points: base + bonus, base, bonus, streak: this.streak };
  }

  addWrong(): void {
    this.wrong += 1;
    this.streak = 0;
  }

  /** Akurasi dalam persen (0–100), dibulatkan. */
  get accuracy(): number {
    const total = this.correct + this.wrong;
    return total === 0 ? 0 : Math.round((this.correct / total) * 100);
  }
}
