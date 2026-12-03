import { RULES } from '../config/GameConfig';
import { getBoss } from '../data/bosses';
import { getBadge } from '../data/badges';
import type { GameMode, SessionSummary } from '../systems/GameSession';
import type { RecordResult } from '../systems/ProgressStore';
import { ICON } from './icons';

/**
 * Panel hasil akhir (versi sementara Phase 6, diperluas Tahap 6–7 untuk
 * Boss Battle + koin/lencana).
 * Layar Result & Game Over yang lengkap dengan desain penuh dibuat di Phase 9.
 */
const TITLES: Record<string, string> = {
  cleared: 'LEVEL CLEAR!',
  time: "TIME'S UP!",
  lives: 'GAME OVER',
  quit: 'SELESAI',
  escaped: 'BOSS BERTAHAN...',
};

const MODE_NAMES: Record<GameMode, string> = {
  practice: 'Practice',
  time: 'Time Challenge',
  level: 'Vocabulary Hunt',
  boss: 'Boss Battle',
};

export class ResultPanel {
  readonly el: HTMLElement;
  private onStart: (mode: GameMode, levelId?: number) => void;

  constructor(onStart: (mode: GameMode, levelId?: number) => void) {
    this.onStart = onStart;
    this.el = document.createElement('div');
    this.el.className = 'overlay result-overlay';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Hasil permainan');
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  hide(): void {
    this.el.hidden = true;
    this.el.innerHTML = '';
  }

  show(s: SessionSummary, r: RecordResult): void {
    const boss = s.mode === 'boss' && s.levelId !== null ? getBoss(s.levelId) : null;
    let title = TITLES[s.reason] ?? 'SELESAI';
    if (s.mode === 'level' && s.reason === 'cleared') title = `KATA DIKUASAI!`;
    if (s.mode === 'boss' && s.reason === 'cleared') title = `LEVEL ${s.levelId} CLEAR!`;
    const stars = [0, 1, 2]
      .map((i) => `<span class="res-star ${i < s.stars ? 'on' : ''}" style="--i:${i}">${ICON.star}</span>`)
      .join('');
    const lastLevel = (s.levelId ?? 0) >= RULES.levelCount;
    const toBoss = s.mode === 'level' && s.won;
    const toNextLevel = s.mode === 'boss' && s.won && !lastLevel;
    const champion = s.mode === 'boss' && s.won && lastLevel;
    const missed = s.missed
      .slice(0, 12)
      .map((w) => `<li><span>${esc(w.indonesian)}</span> → <b>${esc(w.english)}</b></li>`)
      .join('');
    const badges = r.newBadges
      .map(getBadge)
      .filter((b): b is NonNullable<typeof b> => !!b)
      .map((b) => `<li class="res-badge" title="${esc(b.desc)}"><span>${b.icon}</span>${esc(b.name)}</li>`)
      .join('');

    this.el.innerHTML = `
      <div class="wood-panel result-panel">
        <div class="res-mode">${MODE_NAMES[s.mode]}${s.levelId !== null ? ` · Level ${s.levelId}${boss ? ` (${boss.name})` : ''}` : ''}</div>
        <h2 class="panel-title ${s.reason === 'lives' || s.reason === 'escaped' ? 'bad' : ''}">${title}</h2>
        ${champion ? '<p class="res-champion">🏆 Selamat! Semua level & Boss berhasil ditaklukkan!</p>' : ''}
        <div class="res-stars" aria-label="${s.stars} dari 3 bintang">${stars}</div>
        <div class="res-score">
          <span>SCORE</span><b>${s.score}</b>
          ${r.newHighScore ? '<em class="res-best">NEW BEST!</em>' : `<small>Terbaik: ${Math.max(r.previousHigh, s.score)}</small>`}
        </div>
        <dl class="res-stats">
          <div><dt>Benar</dt><dd>${s.correct}</dd></div>
          <div><dt>Salah</dt><dd>${s.wrong}</dd></div>
          <div><dt>Akurasi</dt><dd>${s.accuracy}%</dd></div>
          <div><dt>Streak Terbaik</dt><dd>${s.bestStreak}</dd></div>
        </dl>
        ${r.coinsEarned > 0 ? `<p class="res-coins">🪙 +${r.coinsEarned} koin</p>` : ''}
        ${badges ? `<ul class="res-badges">${badges}</ul>` : ''}
        ${r.unlockedLevel ? `<p class="res-unlock">🔓 Level ${r.unlockedLevel} terbuka!</p>` : ''}
        ${missed ? `<div class="res-review"><h3>Kata yang perlu diulang</h3><ul>${missed}</ul></div>` : ''}
        <div class="res-buttons">
          <button type="button" class="btn btn-green" data-act="again">${ICON.play}<span>MAIN LAGI</span></button>
          ${toBoss ? `<button type="button" class="btn btn-shoot" data-act="boss"><span>LAWAN BOSS 👹</span></button>` : ''}
          ${toNextLevel ? `<button type="button" class="btn btn-shoot" data-act="next"><span>LEVEL ${(s.levelId ?? 0) + 1}</span></button>` : ''}
        </div>
      </div>
    `;
    this.el.querySelector('[data-act="again"]')!.addEventListener('click', () =>
      this.onStart(s.mode, s.levelId ?? undefined),
    );
    this.el.querySelector('[data-act="boss"]')?.addEventListener('click', () =>
      this.onStart('boss', s.levelId ?? undefined),
    );
    this.el.querySelector('[data-act="next"]')?.addEventListener('click', () =>
      this.onStart('level', (s.levelId ?? 0) + 1),
    );
    this.el.hidden = false;
    this.el.querySelector<HTMLButtonElement>('[data-act]')?.focus();
  }
}

function esc(t: string): string {
  return t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}
