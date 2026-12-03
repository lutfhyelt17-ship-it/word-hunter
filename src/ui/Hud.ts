import { ICON } from './icons';

export interface HudState {
  /** null = nyawa tak terbatas (Practice). */
  lives: number | null;
  maxLives: number | null;
  /** Detik tersisa; null = tanpa batas waktu. */
  timeLeft: number | null;
  score: number;
  coins: number;
  /** Teks kotak level, mis. "LEVEL" + "4" / "MODE" + "TIME". */
  levelLabel: string;
  levelValue: string;
  /** Tema level, mis. "FOOD AND DRINKS"; null = disembunyikan. */
  theme: string | null;
  /** Kemajuan soal, mis. "3/30"; null = disembunyikan. */
  goal: string | null;
  streak: number;
  /** Timer = waktu per soal (Boss Battle) → warna bahaya di ≤ 2 detik. */
  questionTimer?: boolean;
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * HUD atas bergaya arcade (satu baris):
 *   LOGO · ❤❤❤ · 🪙 koin · ⭐ skor · LEVEL 4 – TEMA · 🎯 3/30 · ⏱ 00:04 · ⏸
 */
export class Hud {
  readonly el: HTMLElement;
  private state: HudState = {
    lives: 3,
    maxLives: 3,
    timeLeft: 60,
    score: 0,
    coins: 0,
    levelLabel: 'MODE',
    levelValue: 'TIME',
    theme: null,
    goal: null,
    streak: 0,
  };

  constructor(onPause: () => void) {
    this.el = document.createElement('header');
    this.el.className = 'hud';
    this.el.innerHTML = `
      <div class="hud-logo" aria-label="Word Hunter"><span>WORD</span><span>HUNTER</span></div>
      <div class="hud-pill hud-lives" aria-label="Nyawa">
        <span class="hud-hearts"></span><b data-hud="lives" class="sr-only"></b>
      </div>
      <div class="hud-pill hud-coins" aria-label="Koin">
        <span class="hud-icon">${ICON.coin}</span><b data-hud="coins"></b>
      </div>
      <div class="hud-pill hud-score" aria-label="Skor">
        <span class="hud-icon">${ICON.star}</span><b data-hud="score"></b>
      </div>
      <div class="hud-level" aria-label="Level">
        <span class="hud-level-main"><span data-hud="levelLabel"></span> <b data-hud="level"></b></span>
        <span class="hud-theme" data-hud="theme"></span>
      </div>
      <div class="hud-pill hud-goal" aria-label="Progres soal" hidden>
        <span class="hud-icon">${ICON.target}</span><b data-hud="goal"></b>
      </div>
      <div class="hud-pill hud-time" aria-label="Waktu">
        <span class="hud-icon">${ICON.stopwatch}</span><b data-hud="time"></b>
      </div>
      <button type="button" class="hud-pause" aria-label="Pause">${ICON.pause}</button>
    `;
    this.el.querySelector('.hud-pause')!.addEventListener('click', onPause);
    this.render();
  }

  set(patch: Partial<HudState>): void {
    const prev = this.state;
    this.state = { ...this.state, ...patch };
    this.render();
    if (patch.score !== undefined && patch.score !== prev.score) this.bump('.hud-score');
    if (patch.coins !== undefined && patch.coins > prev.coins) this.bump('.hud-coins');
    if (patch.goal !== undefined && patch.goal !== prev.goal && prev.goal !== null) this.bump('.hud-goal');
    if (patch.lives != null && prev.lives != null && patch.lives < prev.lives) this.bump('.hud-lives', 'hurt');
  }

  get(): HudState {
    return { ...this.state };
  }

  private bump(selector: string, cls = 'bump'): void {
    const el = this.el.querySelector(selector);
    if (!el) return;
    el.classList.remove(cls);
    void (el as HTMLElement).offsetWidth; // restart animasi CSS
    el.classList.add(cls);
  }

  private render(): void {
    const s = this.state;
    const hearts = this.el.querySelector('.hud-hearts')!;
    const html =
      s.lives === null || s.maxLives === null
        ? `${ICON.heart(true)}<i class="hud-inf">∞</i>`
        : Array.from({ length: s.maxLives }, (_, i) => ICON.heart(i < (s.lives ?? 0))).join('');
    if (hearts.innerHTML !== html) hearts.innerHTML = html;
    this.text('lives', s.lives === null ? '∞' : String(s.lives));
    this.text('time', s.timeLeft === null ? '∞' : formatTime(s.timeLeft));
    this.text('score', s.score.toLocaleString('en-US'));
    this.text('coins', s.coins.toLocaleString('en-US'));
    this.text('levelLabel', s.levelLabel);
    this.text('level', s.levelValue);
    this.text('theme', s.theme ?? '');
    const level = this.el.querySelector('.hud-level') as HTMLElement;
    level.dataset.kind = s.levelLabel === 'LEVEL' || s.levelLabel === 'BOSS' ? 'level' : 'mode';
    level.classList.toggle('has-theme', !!s.theme);
    const goal = this.el.querySelector<HTMLElement>('.hud-goal')!;
    goal.hidden = s.goal === null;
    this.text('goal', s.goal ?? '');
    const danger = s.timeLeft !== null && s.timeLeft <= (s.questionTimer ? 2 : 10);
    this.el.querySelector('.hud-time')!.classList.toggle('danger', danger);
    this.el.querySelector('.hud-lives')!.classList.toggle('infinite', s.lives === null);
  }

  private text(key: string, value: string): void {
    const el = this.el.querySelector(`[data-hud="${key}"]`);
    if (el && el.textContent !== value) el.textContent = value;
  }
}
