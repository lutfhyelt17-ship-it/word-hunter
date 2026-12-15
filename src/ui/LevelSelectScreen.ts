import { getItemSvgMarkup } from '../art/itemArt';
import { pronunciation } from '../systems/PronunciationManager';
import { settings } from '../systems/Settings';
import { getBossSvgMarkup } from '../art/bossArt';
import { RULES } from '../config/GameConfig';
import { bus } from '../core/EventBus';
import { bossQuestionCount, getBoss } from '../data/bosses';
import { CATEGORY_LABELS, wordsForLevel } from '../data/vocabulary';
import { progress, wordStatus } from '../systems/ProgressStore';

/**
 * Peta Level (Tahap 8) — 10 kartu level. Tiap kartu punya dua tombol:
 * "Belajar & Hunt" (10 kata baru) dan "Boss" (soal kumulatif).
 * Level terkunci sampai Boss level sebelumnya dikalahkan.
 */
export class LevelSelectScreen {
  readonly el: HTMLElement;
  private readonly body: HTMLElement;

  constructor(onClose: () => void) {
    this.el = document.createElement('div');
    this.el.className = 'overlay levels-overlay';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Pilih level');
    this.el.innerHTML = `
      <div class="wood-panel levels-panel">
        <div class="review-head">
          <h2 class="panel-title">PILIH LEVEL</h2>
          <button type="button" class="btn-close" aria-label="Tutup">✕</button>
        </div>
        <div class="levels-body"></div>
      </div>
    `;
    this.body = this.el.querySelector('.levels-body')!;
    this.el.querySelector('.btn-close')!.addEventListener('click', onClose);
    this.body.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-level]');
      if (!btn || btn.disabled) return;
      const levelId = Number(btn.dataset.level);
      // Bacakan pilihan (Bahasa Indonesia) untuk anak yang belum lancar membaca.
      if (btn.dataset.say && !settings.get().muted) void pronunciation.speak(btn.dataset.say, 'id-ID');
      if (btn.dataset.kind === 'boss') bus.emit('boss:preview', { levelId });
      else bus.emit('level:preview', { levelId });
    });
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  hide(): void {
    this.el.hidden = true;
  }

  show(): void {
    this.render();
    this.el.hidden = false;
    this.body.scrollTop = 0;
  }

  private render(): void {
    const d = progress.get();
    this.body.innerHTML = Array.from({ length: RULES.levelCount }, (_, i) => i + 1)
      .map((lv) => {
        const words = wordsForLevel(lv);
        const label = CATEGORY_LABELS[words[0].category];
        const p = d.levels[String(lv)];
        const locked = lv > d.unlocked;
        const boss = getBoss(lv);
        const mastered = words.filter((w) => wordStatus(d.words[w.id]) === 'mastered').length;
        const stars = [0, 1, 2].map((i) => (i < (p?.bossStars ?? 0) ? '★' : '☆')).join('');
        return `<article class="level-card ${locked ? 'locked' : ''}">
          <div class="level-card-art">${locked ? '<span class="level-lock">🔒</span>' : (getBossSvgMarkup(boss.icon) ?? '')}</div>
          <div class="level-card-info">
            <h3><span class="level-cat-ic" aria-hidden="true">${getItemSvgMarkup(words[0].icon) ?? ''}</span>Level ${lv} <small>${esc(label.id)}</small></h3>
            <p class="level-card-meta">
              <span class="${p?.huntCleared ? 'done' : ''}">${p?.huntCleared ? '✓' : '○'} Hunt</span>
              <span class="${p?.bossCleared ? 'done' : ''}">${p?.bossCleared ? '✓' : '○'} ${esc(boss.name)}</span>
              <span class="level-stars">${stars}</span>
            </p>
            <p class="level-card-meta level-card-extra"><small>${mastered}/${words.length} kata dikuasai · Boss: ${bossQuestionCount(lv)} soal</small></p>
            <div class="level-card-buttons">
              <button type="button" class="btn btn-green" data-level="${lv}" data-kind="hunt" data-say="Level ${lv}, ${esc(label.id)}" ${locked ? 'disabled' : ''}><span>📚 Belajar &amp; Hunt</span></button>
              <button type="button" class="btn btn-shoot" data-level="${lv}" data-kind="boss" data-say="Lawan boss ${esc(boss.name)}" ${locked || !p?.huntCleared ? 'disabled' : ''}><span>👹 Boss</span></button>
            </div>
            ${locked ? `<p class="level-hint">Kalahkan Boss Level ${lv - 1} untuk membuka.</p>` : ''}
            ${!locked && !p?.huntCleared ? '<p class="level-hint">Selesaikan Hunt dulu untuk membuka Boss.</p>' : ''}
          </div>
        </article>`;
      })
      .join('');
  }
}

function esc(t: string): string {
  return t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}
