import { bus } from '../core/EventBus';
import { ICON } from './icons';

/**
 * Panel jawaban: pertanyaan, kotak isian, dan tombol SHOOT.
 * - Enter di keyboard = SHOOT.
 * - Di HP, keyboard tetap terbuka setelah menekan SHOOT (fokus dijaga),
 *   sehingga pemain bisa langsung mengetik jawaban berikutnya.
 */
export class AnswerPanel {
  readonly el: HTMLFormElement;
  readonly input: HTMLInputElement;
  private question: HTMLElement;
  private enabled = true;
  private skipBtn: HTMLButtonElement;

  constructor() {
    this.el = document.createElement('form');
    this.el.className = 'answer-panel';
    this.el.setAttribute('autocomplete', 'off');
    this.el.innerHTML = `
      <div class="answer-tab">Apa bahasa Inggrisnya?</div>
      <div class="answer-row">
        <input class="answer-input" type="text" name="answer"
          inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off"
          spellcheck="false" enterkeyhint="send" maxlength="32"
          placeholder="Ketik jawaban…" aria-label="Jawaban dalam bahasa Inggris" />
        <button type="submit" class="btn btn-shoot answer-shoot">
          <span class="shoot-icon">${ICON.crosshair}</span><span>SHOOT!</span>
        </button>
      </div>
      <button type="button" class="answer-skip" hidden>Lewati ⏭</button>
    `;
    this.input = this.el.querySelector('input')!;
    this.question = this.el.querySelector('.answer-tab')!;
    const shoot = this.el.querySelector<HTMLButtonElement>('.answer-shoot')!;

    // Mencegah tombol "mencuri" fokus → keyboard HP tidak menutup.
    shoot.addEventListener('pointerdown', (e) => {
      if (document.activeElement === this.input) e.preventDefault();
    });

    this.skipBtn = this.el.querySelector<HTMLButtonElement>('.answer-skip')!;
    this.skipBtn.addEventListener('pointerdown', (e) => {
      if (document.activeElement === this.input) e.preventDefault();
    });
    this.skipBtn.addEventListener('click', () => {
      if (!this.enabled) return;
      this.clear();
      bus.emit('practice:skip', undefined);
    });

    this.el.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submit();
    });
  }

  private submit(): void {
    if (!this.enabled) return;
    const text = this.input.value;
    if (text.trim() === '') {
      this.shake();
      this.input.focus();
      return;
    }
    bus.emit('answer:submit', { text });
  }

  /** Tombol Lewati hanya ada di Practice Mode. */
  setSkipVisible(on: boolean): void {
    this.skipBtn.hidden = !on;
  }

  setQuestion(text: string): void {
    this.question.textContent = text;
  }

  clear(): void {
    this.input.value = '';
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    this.el.classList.toggle('disabled', !on);
  }

  shake(): void {
    this.el.classList.remove('shake');
    void this.el.offsetWidth;
    this.el.classList.add('shake');
  }
}
