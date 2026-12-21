import { rank } from '../systems/Rank';
import { settings } from '../systems/Settings';
import { MASTERY, RULES } from '../config/GameConfig';
import { bus } from '../core/EventBus';
import { getBoss } from '../data/bosses';
import { getBadge } from '../data/badges';
import type { GameMode, SessionSummary } from '../systems/GameSession';
import { progress, wordStatus, type RecordResult } from '../systems/ProgressStore';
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
    const stats=rank(progress.get());
    const gain=s.correct*10+r.bossBonusXP;
    const up=Math.floor((stats.xp-gain)/200)<stats.level-1;
    const boss = s.mode === 'boss' && s.levelId !== null ? getBoss(s.levelId) : null;
    let title = TITLES[s.reason] ?? 'SELESAI';
    if (s.mode === 'level' && s.reason === 'cleared') title = `HUNT BERHASIL!`;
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
    const solved = s.solved
      .slice(0, 12)
      .map((w) => `<li><span>${esc(w.indonesian)}</span> → <b>${esc(w.english)}</b></li>`)
      .join('');
    // Kata yang statusnya naik jadi "Dikuasai" setelah permainan ini.
    const mastered = s.seen.filter((w) => wordStatus(progress.stat(w.id)) === 'mastered');
    const avgSec = s.avgAnswerMs > 0 ? (s.avgAnswerMs / 1000).toFixed(1) : null;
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
        <div class="rank-result ${up&&!settings.get().quick?'rank-rise':''}">${up?'Naik level! ' : ''}Hunter Lv ${stats.level} · +${gain} XP${r.bossBonusXP ? ' (termasuk 50 XP kristal)' : ''}</div>
        <div class="res-score">
          <span>SCORE</span><b>${s.score}</b>
          ${r.newHighScore ? '<em class="res-best">REKOR BARU!</em>' : `<small>Terbaik: ${Math.max(r.previousHigh, s.score)}</small>`}
        </div>
        <dl class="res-stats">
          <div><dt>Benar</dt><dd>${s.correct}</dd></div>
          <div><dt>Salah</dt><dd>${s.wrong}</dd></div>
          <div><dt>Akurasi</dt><dd>${s.accuracy}%</dd></div>
          <div><dt>Streak Terbaik</dt><dd>${s.bestStreak}</dd></div>
          ${avgSec ? `<div><dt>Rata-rata Jawab</dt><dd>${avgSec} dtk</dd></div>` : ''}
          ${s.questionTotal ? `<div><dt>Soal Dikerjakan</dt><dd>${s.correct + s.wrong}/${s.questionTotal}</dd></div>` : ''}
          <div title="Kata dikuasai = dijawab benar minimal ${MASTERY.masteredCorrect}× dengan akurasi tinggi"><dt>Kata Dikuasai</dt><dd>${mastered.length}/${s.seen.length}</dd><small class="res-note">benar ${MASTERY.masteredCorrect}× = dikuasai</small></div>
        </dl>
        ${r.coinsEarned > 0 ? `<p class="res-coins">🪙 +${r.coinsEarned} koin</p>` : ''}
        ${badges ? `<ul class="res-badges">${badges}</ul>` : ''}
        ${r.unlockedLevel ? `<p class="res-unlock">🔓 Level ${r.unlockedLevel} terbuka!</p>` : ''}
        ${missed ? `<div class="res-review bad"><h3>Kata yang masih sulit</h3><ul>${missed}</ul></div>` : ''}
        ${solved ? `<details class="res-review"><summary>Kata yang berhasil dijawab (${s.solved.length})</summary><ul>${solved}</ul></details>` : ''}
        <div class="res-buttons">
          <button type="button" class="btn btn-green" data-act="again">${ICON.play}<span>${s.mode === 'boss' ? 'ULANGI BOSS' : 'MAIN LAGI'}</span></button>
          ${toBoss ? `<button type="button" class="btn btn-shoot" data-act="boss"><span>LAWAN BOSS 👹</span></button>` : ''}
          ${toNextLevel ? `<button type="button" class="btn btn-shoot" data-act="next"><span>LEVEL ${(s.levelId ?? 0) + 1}</span></button>` : ''}
          <button type="button" class="btn btn-wood" data-act="review"><span>📖 REVIEW</span></button>
          <button type="button" class="btn btn-wood" data-act="menu"><span>🏠 MENU</span></button>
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
    this.el.querySelector('[data-act="review"]')!.addEventListener('click', () => bus.emit('review:open', undefined));
    this.el.querySelector('[data-act="menu"]')!.addEventListener('click', () => bus.emit('menu:open', undefined));
    this.el.hidden = false;
    this.el.querySelector<HTMLButtonElement>('[data-act]')?.focus({ preventScroll: true });
  }
}

function esc(t: string): string {
  return t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}
