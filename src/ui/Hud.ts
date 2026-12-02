import { RULES } from '../config/GameConfig';
import { ICON } from './icons';

export interface HudState {
  lives: number;
  maxLives: number;
  /** Detik tersisa; null = tanpa batas waktu (Practice Mode). */
  timeLeft: number | null;
  score: number;
  level: number;
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * HUD atas: nyawa, waktu, skor, level, dan tombol pause.
 * Nilai diperbarui lewat set(); sistem skor/nyawa/timer asli dibuat di
 * Phase 6 dan cukup memanggil set().
 */
export class Hud {
  readonly el: HTMLElement;
  private state: HudState = {
    lives: RULES.startingLives,
    maxLives: RULES.startingLives,
    timeLeft: RULES.timeChallengeSeconds,
    score: 0,
    level: 1,
  };

  constructor(onPause: () => void) {
    this.el = document.createElement('header');
    this.el.className = 'hud';
    this.el.innerHTML = `
      <div class="hud-pill hud-lives" aria-label="Nyawa">
        <span class="hud-hearts"></span>
        <span class="hud-label">LIVES:</span><b data-hud="lives"></b>
      </div>
      <div class="hud-pill hud-time" aria-label="Waktu">
        <span class="hud-icon">${ICON.stopwatch}</span>
        <span class="hud-label">TIME:</span><b data-hud="time"></b>
      </div>
      <div class="hud-pill hud-score" aria-label="Skor">
        <span class="hud-icon">${ICON.star}</span>
        <span class="hud-label">SCORE:</span><b data-hud="score"></b>
      </div>
      <div class="hud-level" aria-label="Level"><span>LEVEL</span> <b data-hud="level"></b></div>
      <button type="button" class="hud-pause" aria-label="Pause">${ICON.pause}</button>
    `;
    this.el.querySelector('.hud-pause')!.addEventListener('click', onPause);
    this.render();
  }

  set(patch: Partial<HudState>): void {
    const prevScore = this.state.score;
    this.state = { ...this.state, ...patch };
    this.render();
    if (patch.score !== undefined && patch.score !== prevScore) this.bump('.hud-score');
  }

  get(): HudState {
    return { ...this.state };
  }

  private bump(selector: string): void {
    const el = this.el.querySelector(selector);
    if (!el) return;
    el.classList.remove('bump');
    void (el as HTMLElement).offsetWidth; // restart animasi CSS
    el.classList.add('bump');
  }

  private render(): void {
    const s = this.state;
    const hearts = this.el.querySelector('.hud-hearts')!;
    hearts.innerHTML = Array.from({ length: s.maxLives }, (_, i) => ICON.heart(i < s.lives)).join('');
    this.text('lives', String(s.lives));
    this.text('time', s.timeLeft === null ? '∞' : formatTime(s.timeLeft));
    this.text('score', String(s.score));
    this.text('level', String(s.level));
    this.el.querySelector('.hud-time')!.classList.toggle('danger', s.timeLeft !== null && s.timeLeft <= 10);
  }

  private text(key: string, value: string): void {
    const el = this.el.querySelector(`[data-hud="${key}"]`);
    if (el && el.textContent !== value) el.textContent = value;
  }
}
