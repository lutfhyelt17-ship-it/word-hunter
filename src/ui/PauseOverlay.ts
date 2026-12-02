import { ICON } from './icons';

/** Layar jeda sederhana (versi lengkap dengan Restart/Main Menu: Phase 9). */
export class PauseOverlay {
  readonly el: HTMLElement;

  constructor(onResume: () => void) {
    this.el = document.createElement('div');
    this.el.className = 'overlay';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Permainan dijeda');
    this.el.innerHTML = `
      <div class="wood-panel">
        <h2 class="panel-title">PAUSED</h2>
        <button type="button" class="btn btn-green" data-action="resume">${ICON.play}<span>RESUME</span></button>
      </div>
    `;
    this.el.querySelector('[data-action="resume"]')!.addEventListener('click', onResume);
  }

  show(): void {
    this.el.hidden = false;
    this.el.querySelector<HTMLButtonElement>('button')?.focus();
  }

  hide(): void {
    this.el.hidden = true;
  }

  get visible(): boolean {
    return !this.el.hidden;
  }
}
