import { CATEGORY_LABELS, wordsForLevel, type VocabEntry } from '../data/vocabulary';
import { getItemSvgMarkup } from '../art/itemArt';
import { pronunciation } from '../systems/PronunciationManager';
import { ICON } from './icons';

/**
 * LearnScreen — Tahap 5, langkah 1 dari tiap Level Adventure:
 * "Belajar 10 kosakata baru" SEBELUM Vocabulary Hunt dimulai.
 *
 * Menampilkan 10 kartu (gambar + kata Indonesia + kata Inggris + tombol
 * dengar). Pemain boleh mengetuk tiap kartu sebanyak yang ia mau. Tombol
 * "MULAI VOCABULARY HUNT" baru muncul aktif (dan di-highlight) setelah
 * layar ini pertama dibuka — Boss Battle kumulatif menyusul di Tahap 6.
 */
export class LearnScreen {
  readonly el: HTMLElement;
  private readonly title: HTMLElement;
  private readonly grid: HTMLElement;
  private onStart: (() => void) | null = null;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'overlay learn-overlay';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Belajar kosakata level ini');
    this.el.innerHTML = `
      <div class="wood-panel learn-panel">
        <div class="learn-head">
          <h2 class="panel-title">BELAJAR DULU!</h2>
          <p class="learn-sub"></p>
        </div>
        <p class="learn-hint">Ketuk kartu untuk mendengar pengucapannya 🔊</p>
        <div class="learn-grid"></div>
        <button type="button" class="btn btn-green learn-start">
          ${ICON.play}<span>MULAI VOCABULARY HUNT</span>
        </button>
      </div>
    `;
    this.title = this.el.querySelector('.learn-sub')!;
    this.grid = this.el.querySelector('.learn-grid')!;
    this.el.querySelector('.learn-start')!.addEventListener('click', () => this.onStart?.());

    this.grid.addEventListener('click', (e) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>('.learn-card');
      if (!card) return;
      pronunciation.unlock();
      this.speak(card);
    });
  }

  /** Tampilkan 10 kata level ini. */
  show(levelId: number, onStart: () => void): void {
    this.onStart = onStart;
    const words = wordsForLevel(levelId);
    const label = CATEGORY_LABELS[words[0]?.category];
    this.title.textContent = `Level ${levelId}: ${label.id} (${label.en})`;
    this.grid.innerHTML = words.map((w, i) => this.cardHtml(w, i)).join('');
    this.el.hidden = false;
    this.el.scrollTop = 0;
    this.el.querySelector<HTMLElement>('.learn-panel')!.scrollTop = 0;
  }

  hide(): void {
    pronunciation.stop();
    this.el.hidden = true;
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  private cardHtml(w: VocabEntry, i: number): string {
    const svg = getItemSvgMarkup(w.icon) ?? '';
    return `
      <button type="button" class="learn-card" data-en="${esc(w.english)}" aria-label="Dengar ${esc(w.english)}">
        <span class="learn-img">${svg}</span>
        <span class="learn-id">${esc(w.indonesian)}</span>
        <span class="learn-en">${esc(w.english.toUpperCase())}</span>
        <span class="learn-speaker" aria-hidden="true">🔊</span>
        <span class="learn-no">${i + 1}</span>
      </button>`;
  }

  private speak(card: HTMLElement): void {
    this.grid.querySelectorAll('.learn-card.speaking').forEach((c) => c.classList.remove('speaking'));
    card.classList.add('speaking');
    void pronunciation.speak(card.dataset.en ?? '');
  }
}

function esc(t: string): string {
  return t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}
