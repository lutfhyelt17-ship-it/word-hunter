import { getItemSvgMarkup } from '../art/itemArt';
import { CATEGORY_LABELS, VOCABULARY, wordsForLevel, type VocabEntry } from '../data/vocabulary';
import { progress } from '../systems/ProgressStore';
import { isNewWord, wordAccuracy, wordAvgMs, wordStatus, type WordStat, type WordStatus } from '../systems/ProgressStore';

const STATUS_LABEL: Record<WordStatus, string> = {
  struggling: 'Belum Dikuasai',
  learning: 'Sedang Dipelajari',
  mastered: 'Dikuasai',
};

/**
 * VocabularyReviewScreen — daftar 100 kata beserta riwayat belajarnya.
 * Di bagian atas ada ringkasan "kata yang masih sulit" supaya pemain tahu
 * apa yang perlu diulang; kata-kata itulah yang paling sering keluar di
 * Boss Battle berikutnya (lihat AdaptiveSelector).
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
          <span class="review-chip struggling">Belum Dikuasai</span>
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
    this.body.scrollTop = 0;
  }

  hide(): void {
    this.el.hidden = true;
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  private render(): void {
    const data = progress.get();
    const stat = (w: VocabEntry) => data.words[w.id];

    const hard = VOCABULARY.filter((w) => !isNewWord(stat(w)) && wordStatus(stat(w)) === 'struggling')
      .sort((a, b) => wordAccuracy(stat(a)) - wordAccuracy(stat(b)))
      .slice(0, 12);

    const sections = Array.from({ length: 10 }, (_, i) => i + 1).map((lv) => {
      const words = wordsForLevel(lv);
      const label = CATEGORY_LABELS[words[0]?.category];
      const cards = words.map((w) => card(w, stat(w))).join('');
      const mastered = words.filter((w) => wordStatus(stat(w)) === 'mastered').length;
      return `<section class="review-level">
        <h3>Level ${lv}: ${esc(label.id)} <small>(${mastered}/${words.length} dikuasai)</small></h3>
        <div class="review-grid">${cards}</div>
      </section>`;
    });

    const totalMastered = VOCABULARY.filter((w) => wordStatus(stat(w)) === 'mastered').length;
    const practiced = VOCABULARY.filter((w) => !isNewWord(stat(w))).length;
    this.body.innerHTML = `
      <p class="review-summary">🪙 ${data.coins} koin · ${totalMastered}/${VOCABULARY.length} kata dikuasai · ${practiced} kata pernah dilatih</p>
      ${
        hard.length
          ? `<section class="review-level review-hard">
              <h3>⚠️ Kata yang masih sulit <small>(paling sering muncul di Boss berikutnya)</small></h3>
              <div class="review-grid">${hard.map((w) => card(w, stat(w))).join('')}</div>
            </section>`
          : ''
      }
      ${sections.join('')}
    `;
  }
}

function card(w: VocabEntry, s: WordStat | undefined): string {
  const status = wordStatus(s);
  const svg = getItemSvgMarkup(w.icon) ?? '';
  const detail = isNewWord(s)
    ? 'Belum pernah muncul'
    : `${Math.round(wordAccuracy(s) * 100)}% benar · ${s!.correct}/${s!.seen} · ${(wordAvgMs(s) / 1000).toFixed(1)} dtk`;
  return `<div class="review-card ${status}${isNewWord(s) ? ' untouched' : ''}">
    <span class="review-img">${svg}</span>
    <span class="review-word">${esc(w.indonesian)} — <b>${esc(w.english)}</b></span>
    <span class="review-status">${STATUS_LABEL[status]}</span>
    <span class="review-detail">${esc(detail)}</span>
  </div>`;
}

function esc(t: string): string {
  return t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}
