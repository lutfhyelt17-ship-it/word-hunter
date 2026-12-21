import { getItemSvgMarkup } from '../art/itemArt';
import { pronunciation } from '../systems/PronunciationManager';
import { settings } from '../systems/Settings';
import { ICON } from './icons';
import { getBossSvgMarkup } from '../art/bossArt';
import { bus } from '../core/EventBus';
import { bossQuestionCount, getBoss } from '../data/bosses';
import { CATEGORY_LABELS, wordsForLevel } from '../data/vocabulary';
import { progress, wordStatus } from '../systems/ProgressStore';

/**
 * Peta Level (Tahap 8) — 10 kartu level. Tiap kartu punya dua tombol:
 * "Belajar & Hunt" (10 kata baru) dan "Boss" (soal kumulatif).
 * Level terkunci sampai Boss level sebelumnya dikalahkan.
 */
const WORLDS = ['Wild Forest', 'Fruit Valley', 'Green Garden', 'Food Village', 'Body Temple', 'Family Town', 'Knowledge Academy', 'Hidden House', 'Turbo City', 'Storm Mountain'] as const;
const WORLD_COLORS = ['#3a9362', '#d57c43', '#77a84f', '#bd7161', '#7b89b1', '#c88f47', '#558eb6', '#9d75a7', '#53798d', '#5676a6'] as const;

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
          <div><h2 class="panel-title">Peta Lexoria</h2><p class="map-sub">Pilih wilayah untuk memulai petualangan.</p></div>
          <button type="button" class="btn-close" aria-label="Tutup">✕</button>
        </div>
        <div class="levels-body lexoria-map"></div>
      </div>
    `;
    this.body = this.el.querySelector('.levels-body')!;
    this.el.querySelector('.btn-close')!.addEventListener('click', onClose);
    this.body.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-level]');
      if (!btn || btn.disabled) {
        const node = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-world]');
        if (node) this.selectWorld(Number(node.dataset.world));
        return;
      }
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
    this.body.querySelector<HTMLButtonElement>('.world-node[data-world="' + progress.get().unlocked + '"]')?.focus({ preventScroll: true });
  }

  private render(): void {
    const d = progress.get();
    this.body.innerHTML = `
      <div class="world-map-path" role="group" aria-label="Peta 10 wilayah">
        ${WORLDS.map((world, i) => {
          const lv = i + 1, p = d.levels[String(lv)], locked = lv > d.unlocked;
          const word = wordsForLevel(lv)[0];
          return `<button type="button" class="world-node ${locked ? 'locked' : ''} ${p?.bossCleared ? 'cleared' : ''}" data-world="${lv}" aria-pressed="false" style="--world-color:${WORLD_COLORS[i]};--scene:url('${new URL('./paint/worlds.webp',document.baseURI).href}');--tile:${i%2*100}% ${Math.floor(i/2)*25}%">
            <span class="world-number">${lv}</span><span class="world-art">${getItemSvgMarkup(word.icon) ?? ''}</span>
            <strong>${world}</strong><small>${locked ? 'Terkunci' : p?.bossCleared ? '◆ Selesai' : 'Tersedia'}</small>
          </button>`;
        }).join('')}
      </div>
      <div class="world-detail" aria-live="polite"></div>
    `;
    this.selectWorld(d.unlocked);
  }

  private selectWorld(lv: number): void {
    if (!Number.isInteger(lv) || lv < 1 || lv > WORLDS.length) return;
    const d = progress.get();
    const p = d.levels[String(lv)];
    const words = wordsForLevel(lv);
    const label = CATEGORY_LABELS[words[0].category];
    const locked = lv > d.unlocked;
    const mastered = words.filter((w) => wordStatus(d.words[w.id]) === 'mastered').length;
    const boss = getBoss(lv);
    const stars = [0, 1, 2].map((i) => i < (p?.bossStars ?? 0) ? '★' : '☆').join('');
    this.body.querySelectorAll<HTMLButtonElement>('.world-node').forEach(node => node.setAttribute('aria-pressed', String(Number(node.dataset.world) === lv)));
    this.body.querySelector<HTMLElement>('.world-detail')!.innerHTML = `
      <div class="world-detail-art" style="--world-color:${WORLD_COLORS[lv - 1]}">${getBossSvgMarkup(boss.icon) ?? ''}</div>
      <div class="world-detail-info">
        <p class="world-eyebrow">LEVEL ${lv} · ${esc(label.id)}</p>
        <h3>${WORLDS[lv - 1]}</h3>
        <p class="world-meta">${esc(boss.name)} · ${bossQuestionCount(lv)} soal boss <span class="level-stars">${stars}</span></p>
        <div class="world-progress"><span style="width:${mastered / words.length * 100}%"></span></div>
        <p class="world-meta">${mastered}/${words.length} kata dikuasai</p>
        <div class="level-card-buttons">
          <button type="button" class="btn btn-green" data-level="${lv}" data-kind="hunt" data-say="Level ${lv}, ${esc(label.id)}" ${locked ? 'disabled' : ''}>${ICON.play}<span>${p?.huntCleared ? 'Ulang Hunt' : 'Belajar &amp; Hunt'}</span></button>
          <button type="button" class="btn btn-shoot" data-level="${lv}" data-kind="boss" data-say="Lawan boss ${esc(boss.name)}" ${locked || !p?.huntCleared ? 'disabled' : ''}><span>Boss Battle</span></button>
        </div>
        <p class="world-meta">${locked ? 'Kalahkan boss wilayah sebelumnya untuk membuka.' : p?.bossCleared ? 'Kristal telah diperoleh.' : p?.huntCleared ? 'Boss siap ditantang!' : 'Selesaikan Hunt untuk membuka Boss.'}</p>
      </div>`;
  }
}

function esc(t: string): string {
  return t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}
