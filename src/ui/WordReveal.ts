/**
 * Kartu kata yang muncul SETELAH target hancur:
 *   🔊 APPLE  (Apel)
 * Tombol speaker memutar ulang pengucapan.
 */
export class WordReveal {
  readonly el: HTMLElement;
  private readonly word: HTMLElement;
  private readonly meaning: HTMLElement;
  private onReplay: (() => void) | null = null;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'word-reveal';
    this.el.hidden = true;
    this.el.setAttribute('role', 'status');
    this.el.innerHTML = `
      <button type="button" class="word-speaker" aria-label="Dengarkan lagi">🔊</button>
      <div class="word-text"><b class="word-en"></b><span class="word-id"></span></div>
    `;
    this.word = this.el.querySelector('.word-en')!;
    this.meaning = this.el.querySelector('.word-id')!;
    this.el.querySelector('.word-speaker')!.addEventListener('click', () => {
      this.pulse();
      this.onReplay?.();
    });
  }

  show(english: string, indonesian: string, x: number, y: number, onReplay: () => void): void {
    this.onReplay = onReplay;
    this.word.textContent = english.toUpperCase();
    this.meaning.textContent = indonesian;
    this.el.hidden = false;
    // Ukur lebar kartu sebenarnya agar tidak keluar layar.
    const root = this.el.parentElement;
    const w = root?.clientWidth ?? window.innerWidth;
    const half = this.el.offsetWidth / 2;
    this.el.style.left = `${Math.max(half + 6, Math.min(w - half - 6, x))}px`;
    this.el.style.top = `${y}px`;
    this.el.classList.remove('out');
    this.pulse();
  }

  hide(): void {
    if (this.el.hidden) return;
    this.el.classList.add('out');
    window.setTimeout(() => {
      if (this.el.classList.contains('out')) this.el.hidden = true;
    }, 220);
  }

  private pulse(): void {
    const b = this.el.querySelector('.word-speaker')!;
    b.classList.remove('speaking');
    void (b as HTMLElement).offsetWidth;
    b.classList.add('speaking');
  }
}
