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

const CHOICE_TAB = 'Apa bahasa Inggrisnya?';
const VOICE_TAB = 'Ucapkan dalam bahasa Inggris!';
export type MicState = 'idle' | 'listening' | 'thinking' | 'blocked';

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
  private mode: 'choice' | 'voice' = 'choice';
  private readonly micBtn: HTMLButtonElement;
  private readonly voiceHint: HTMLElement;
  private readonly voiceFallback: HTMLButtonElement;
  private micTap: (() => void) | null = null;
  private fallbackTap: (() => void) | null = null;

  constructor() {
    this.el = document.createElement('section');
    this.el.className = 'answer-panel choice-panel';
    this.el.setAttribute('aria-label', 'Pilih jawaban');
    this.el.innerHTML = `
      <div class="answer-tab">
        <button type="button" class="tab-speaker" disabled aria-label="Dengarkan pengucapan">${ICON.speaker}</button>
        <span class="tab-text" aria-live="polite">${CHOICE_TAB}</span>
      </div>
      <button type="button" class="panel-chip answer-skip" hidden>Lewati ⏭</button>
      <div class="choice-grid" role="group"></div>
      <div class="voice-box" hidden>
        <button type="button" class="mic-btn" data-state="idle" aria-label="Ketuk lalu ucapkan jawabannya">
          <svg viewBox="0 0 32 32" aria-hidden="true"><rect x="11" y="3" width="10" height="17" rx="5" fill="#fff" stroke="#2b1a0e" stroke-width="2.2"/><path d="M6.5 15 Q6.5 24 16 24 Q25.5 24 25.5 15 M16 24 V29 M11 29 H21" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>
          <span class="mic-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        </button>
        <p class="voice-hint" aria-live="polite"></p>
        <button type="button" class="voice-fallback panel-chip" hidden>Pakai tombol pilihan</button>
      </div>
    `;
    this.tab = this.el.querySelector('.answer-tab')!;
    this.tabText = this.el.querySelector('.tab-text')!;
    this.grid = this.el.querySelector('.choice-grid')!;
    this.skipBtn = this.el.querySelector('.answer-skip')!;
    this.replayBtn = this.el.querySelector('.tab-speaker')!;
    this.micBtn = this.el.querySelector('.mic-btn')!;
    this.voiceHint = this.el.querySelector('.voice-hint')!;
    this.voiceFallback = this.el.querySelector('.voice-fallback')!;
    this.micBtn.addEventListener('click', () => {
      pronunciation.unlock();
      if (!this.locked) this.micTap?.();
    });
    this.voiceFallback.addEventListener('click', () => this.fallbackTap?.());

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
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || this.mode === 'voice') return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) this.buttons[n - 1]?.click();
    });
  }

  private get defaultTab(): string {
    return this.mode === 'voice' ? VOICE_TAB : CHOICE_TAB;
  }

  /** Ganti cara menjawab: tombol pilihan (klasik) atau mikrofon (suara). */
  setMode(mode: 'choice' | 'voice'): void {
    this.mode = mode;
    this.el.classList.toggle('voice-mode', mode === 'voice');
    this.el.querySelector<HTMLElement>('.voice-box')!.hidden = mode !== 'voice';
    this.grid.hidden = mode === 'voice';
    this.el.setAttribute('aria-label', mode === 'voice' ? 'Ucapkan jawaban' : 'Pilih jawaban');
    this.setMicState('idle');
    this.setTab(this.defaultTab);
    this.render();
  }

  get voiceMode(): boolean {
    return this.mode === 'voice';
  }

  /** Tombol mikrofon & tombol "Pakai tombol pilihan". */
  onVoice(tap: () => void, fallback: () => void): void {
    this.micTap = tap;
    this.fallbackTap = fallback;
  }

  /** Status mikrofon + teks petunjuk kecil di bawahnya. */
  setMicState(state: MicState, hint = ''): void {
    this.micBtn.dataset.state = state;
    this.el.dataset.mic = state;
    this.voiceHint.textContent =
      hint ||
      (state === 'listening' ? 'Aku mendengarkan…' : state === 'thinking' ? 'Sebentar ya…' : 'Ketuk 🎤 lalu ucapkan jawabannya');
    this.voiceFallback.hidden = state !== 'blocked';
    this.micBtn.setAttribute('aria-pressed', String(state === 'listening'));
  }

  /** Ganti teks bar pertanyaan sementara (mis. "Hampir! Ulangi ya"). */
  say(text: string, tone: '' | 'good' | 'bad' = '', resetMs = 0): void {
    this.setTab(text, tone, resetMs);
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
    this.setTab(this.defaultTab);
    this.render();
  }

  /** Warnai tombol sesuai hasil. */
  showResult(chosenId: string, correctId: string, correct: boolean, retry: boolean): void {
    const chosen = this.buttons.find((b) => b.dataset.id === chosenId);
    const right = this.buttons.find((b) => b.dataset.id === correctId);
    chosen?.classList.remove('picked');
    if (correct) {
      chosen?.classList.add('correct');
      this.setTab('BENAR! ✓', 'good');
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
    this.setTab('HAMPIR! Lihat yang hijau 👉', 'bad', retry ? 1600 : 0);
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
    if (resetMs) this.tabTimer = window.setTimeout(() => this.setTab(this.defaultTab), resetMs);
  }

  private render(): void {
    this.el.classList.toggle('disabled', this.locked);
    for (const b of this.buttons) b.setAttribute('aria-disabled', String(this.locked || b.disabled));
  }
}
