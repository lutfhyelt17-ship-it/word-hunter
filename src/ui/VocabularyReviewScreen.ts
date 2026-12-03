import { getItemSvgMarkup } from '../art/itemArt';
import { CATEGORY_LABELS, VOCABULARY, wordsForLevel } from '../data/vocabulary';
import { progress } from '../systems/ProgressStore';
import { wordStatus, type WordStatus } from '../systems/ProgressStore';

const STATUS_LABEL: Record<WordStatus, string> = { new: 'Baru', learning: 'Sedang Dipelajari', mastered: 'Dikuasai' };

/**
 * VocabularyReviewScreen — Tahap 7: daftar 100 kata + status belajarnya
 * (Baru / Sedang Dipelajari / Dikuasai), dikelompokkan per level.
 */
export class VocabularyReviewScreen {
  readonly el: HTMLElement;
  private readonly body: HTMLElement;

  constructor(onClose: () => void) {
    this.el = document.createElement('div');
    this.el.className = 'overlay review-overlay';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Vocabulary Review');
    this.el.innerHTML = `
      <div class="wood-panel review-panel">
        <div class="review-head">
          <h2 class="panel-title">VOCABULARY REVIEW</h2>
          <button type="button" class="btn-close" aria-label="Tutup">✕</button>
        </div>
        <div class="review-legend">
          <span class="review-chip new">Baru</span>
          <span class="review-chip learning">Sedang Dipelajari</span>
          <span class="review-chip mastered">Dikuasai</span>
        </div>
        <div class="review-body"></div>
      </div>
    `;
    this.body = this.el.querySelector('.review-body')!;
    this.el.querySelector('.btn-close')!.addEventListener('click', onClose);
  }

  show(): void {
    this.render();
    this.el.hidden = false;
  }

  hide(): void {
    this.el.hidden = true;
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  private render(): void {
    const data = progress.get();
    const sections = Array.from({ length: 10 }, (_, i) => i + 1).map((lv) => {
      const words = wordsForLevel(lv);
      const label = CATEGORY_LABELS[words[0]?.category];
      const cards = words
        .map((w) => {
          const status = wordStatus(data.words[w.id]);
          const svg = getItemSvgMarkup(w.icon) ?? '';
          return `<div class="review-card ${status}">
            <span class="review-img">${svg}</span>
            <span class="review-word">${esc(w.indonesian)} — <b>${esc(w.english)}</b></span>
            <span class="review-status">${STATUS_LABEL[status]}</span>
          </div>`;
        })
        .join('');
      const mastered = words.filter((w) => wordStatus(data.words[w.id]) === 'mastered').length;
      return `<section class="review-level">
        <h3>Level ${lv}: ${esc(label.id)} <small>(${mastered}/${words.length} dikuasai)</small></h3>
        <div class="review-grid">${cards}</div>
      </section>`;
    });
    const totalMastered = VOCABULARY.filter((w) => wordStatus(data.words[w.id]) === 'mastered').length;
    this.body.innerHTML = `
      <p class="review-summary">🪙 ${data.coins} koin · ${totalMastered}/${VOCABULARY.length} kata dikuasai</p>
      ${sections.join('')}
    `;
  }
}

function esc(t: string): string {
  return t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}
