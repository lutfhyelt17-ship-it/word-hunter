/** Pesan singkat yang muncul lalu hilang sendiri. */
export class Toast {
  readonly el: HTMLElement;
  private timer = 0;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'toast';
    this.el.setAttribute('role', 'status');
    this.el.setAttribute('aria-live', 'polite');
  }

  show(html: string, ms = 2200): void {
    this.el.innerHTML = html;
    this.el.classList.add('show');
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.el.classList.remove('show'), ms);
  }
}
