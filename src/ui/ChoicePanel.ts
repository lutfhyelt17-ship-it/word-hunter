import { bus } from '../core/EventBus';
import { pronunciation } from '../systems/PronunciationManager';
import { ICON } from './icons';

/**
 * Panel jawaban PILIHAN GANDA: pertanyaan + 4 tombol jawaban.
 * Tidak ada kolom ketik → keyboard HP tidak pernah muncul.
 *
 * Pengaman sentuhan ganda: setelah satu tombol disentuh, panel langsung
 * terkunci sampai game memberi hasil (dan GameSession juga menolak
 * jawaban kedua untuk soal yang sama).
 */
export interface ChoiceItem {
  id: string;
  label: string;
}

const DEFAULT_TAB = 'Apa bahasa Inggrisnya?';

export class ChoicePanel {
  readonly el: HTMLElement;
  private readonly tab: HTMLElement;
  private readonly tabText: HTMLElement;
  private readonly grid: HTMLElement;
  private readonly skipBtn: HTMLButtonElement;
  private readonly replayBtn: HTMLButtonElement;
  private buttons: HTMLButtonElement[] = [];
  /** Dikunci oleh game (animasi berjalan). */
  private gameLocked = false;
  /** Dikunci karena pemain sudah memilih & menunggu hasil. */
  private waiting = false;
  private tabTimer = 0;
  private onReplay: (() => void) | null = null;

  constructor() {
    this.el = document.createElement('section');
    this.el.className = 'answer-panel choice-panel';
    this.el.setAttribute('aria-label', 'Pilih jawaban');
    this.el.innerHTML = `
      <div class="answer-tab">
        <button type="button" class="tab-speaker" disabled aria-label="Dengarkan pengucapan">${ICON.speaker}</button>
        <span class="tab-text" aria-live="polite">${DEFAULT_TAB}</span>
      </div>
      <button type="button" class="panel-chip answer-skip" hidden>Lewati ⏭</button>
      <div class="choice-grid" role="group"></div>
    `;
    this.tab = this.el.querySelector('.answer-tab')!;
    this.tabText = this.el.querySelector('.tab-text')!;
    this.grid = this.el.querySelector('.choice-grid')!;
    this.skipBtn = this.el.querySelector('.answer-skip')!;
    this.replayBtn = this.el.querySelector('.tab-speaker')!;

    this.skipBtn.addEventListener('click', () => {
      if (this.locked) return;
      bus.emit('practice:skip', undefined);
    });
    this.replayBtn.addEventListener('click', () => {
      pronunciation.unlock();
      this.replayBtn.classList.remove('speaking');
      void this.replayBtn.offsetWidth;
      this.replayBtn.classList.add('speaking');
      this.onReplay?.();
    });

    // Klik / sentuh / Enter pada tombol pilihan.
    this.grid.addEventListener('click', (e) => {
      // Lapisan kedua: pastikan suara "terbuka" walau listener global
      // di main.ts entah kenapa belum sempat jalan.
      pronunciation.unlock();
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.choice-btn');
      if (!btn || btn.disabled || this.locked) return;
      this.waiting = true;
      this.render();
      btn.classList.add('picked');
      bus.emit('answer:choose', { id: btn.dataset.id! });
    });

    // Keyboard komputer: tombol 1–4 memilih jawaban.
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) this.buttons[n - 1]?.click();
    });
  }

  private get locked(): boolean {
    return this.gameLocked || this.waiting;
  }

  /** Tampilkan soal baru. */
  setChoices(choices: ChoiceItem[]): void {
    this.waiting = false;
    this.grid.innerHTML = '';
    this.buttons = choices.map((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice-btn';
      b.dataset.id = c.id;
      b.style.setProperty('--len', String(Math.max(4, c.label.length)));
      b.innerHTML = `<span class="choice-key">${i + 1}</span><span class="choice-label"></span>`;
      b.querySelector('.choice-label')!.textContent = c.label.toUpperCase();
      this.grid.append(b);
      return b;
    });
    this.setTab(DEFAULT_TAB);
    this.render();
  }

  /** Warnai tombol sesuai hasil. */
  showResult(chosenId: string, correctId: string, correct: boolean, retry: boolean): void {
    const chosen = this.buttons.find((b) => b.dataset.id === chosenId);
    const right = this.buttons.find((b) => b.dataset.id === correctId);
    chosen?.classList.remove('picked');
    if (correct) {
      chosen?.classList.add('correct');
      this.setTab('CORRECT! ✓', 'good');
      return;
    }
    if (chosen) {
      chosen.classList.add('wrong');
      chosen.disabled = true;
    }
    if (retry) {
      // Practice: jawaban yang benar ditandai, pemain mencoba lagi.
      right?.classList.add('hint');
      this.waiting = false;
    } else {
      right?.classList.add('reveal');
    }
    this.setTab('WRONG ANSWER ✗', 'bad', retry ? 1600 : 0);
    this.render();
  }

  setEnabled(on: boolean): void {
    this.gameLocked = !on;
    this.render();
  }

  setSkipVisible(on: boolean): void {
    this.skipBtn.hidden = !on;
  }

  /**
   * Tombol 🔊 di bar pertanyaan: memutar ulang kata terakhir (kata yang
   * baru ditembak, atau jawaban benar setelah pemain salah).
   */
  setReplay(word: string | null, onReplay: (() => void) | null): void {
    this.onReplay = onReplay;
    this.replayBtn.disabled = !word;
    this.replayBtn.dataset.word = word ? word.toUpperCase() : '';
    this.replayBtn.setAttribute('aria-label', word ? `Dengarkan lagi: ${word}` : 'Dengarkan pengucapan');
    this.replayBtn.title = word ? `Dengarkan: ${word.toUpperCase()}` : '';
  }

  shake(): void {
    this.el.classList.remove('shake');
    void this.el.offsetWidth;
    this.el.classList.add('shake');
  }

  private setTab(text: string, tone: '' | 'good' | 'bad' = '', resetMs = 0): void {
    clearTimeout(this.tabTimer);
    this.tabText.textContent = text;
    this.tab.dataset.tone = tone;
    if (resetMs) this.tabTimer = window.setTimeout(() => this.setTab(DEFAULT_TAB), resetMs);
  }

  private render(): void {
    this.el.classList.toggle('disabled', this.locked);
    for (const b of this.buttons) b.setAttribute('aria-disabled', String(this.locked || b.disabled));
  }
}
