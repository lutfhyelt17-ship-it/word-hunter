import { bus } from '../core/EventBus';
import { pronunciation } from '../systems/PronunciationManager';
import { settings } from '../systems/Settings';
import { ICON } from './icons';

/** Layar jeda: lanjut bermain, pengaturan suara, atau kembali ke Menu Utama. */
export class PauseOverlay {
  readonly el: HTMLElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly volume: HTMLInputElement;

  constructor(onResume: () => void) {
    this.el = document.createElement('div');
    this.el.className = 'overlay';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Permainan dijeda');
    this.el.innerHTML = `
      <div class="wood-panel pause-panel">
        <h2 class="panel-title">ISTIRAHAT</h2>
        <div class="sound-row">
          <button type="button" class="sound-toggle" aria-pressed="false"></button>
          <label class="sound-volume">
            <span>Volume ucapan</span>
            <input type="range" min="0" max="100" step="5" aria-label="Volume ucapan" />
          </label>
          <button type="button" class="sound-test" aria-label="Tes suara">🔊 Tes</button>
        </div>
        <p class="sound-note" hidden>Browser ini tidak mendukung suara ucapan. Game tetap bisa dimainkan.</p>
        <div class="pause-buttons">
          <button type="button" class="btn btn-green" data-action="resume">${ICON.play}<span>LANJUT</span></button>
          <button type="button" class="btn btn-wood" data-action="menu"><span>🏠 MENU</span></button>
        </div>
      </div>
    `;
    this.muteBtn = this.el.querySelector('.sound-toggle')!;
    this.volume = this.el.querySelector('.sound-volume input')!;
    this.el.querySelector('[data-action="resume"]')!.addEventListener('click', onResume);
    this.el.querySelector('[data-action="menu"]')!.addEventListener('click', () => {
      onResume();
      bus.emit('menu:open', undefined);
    });
    this.muteBtn.addEventListener('click', () => settings.set({ muted: !settings.get().muted }));
    this.volume.addEventListener('input', () => settings.set({ voiceVolume: Number(this.volume.value) / 100, muted: false }));
    this.el.querySelector('.sound-test')!.addEventListener('click', () => void pronunciation.speak('Word Hunter'));
    (this.el.querySelector('.sound-note') as HTMLElement).hidden = pronunciation.supported;
    settings.onChange(() => this.renderSound());
    this.renderSound();
  }

  private renderSound(): void {
    const s = settings.get();
    this.muteBtn.textContent = s.muted ? '🔇 Suara: OFF' : '🔊 Suara: ON';
    this.muteBtn.setAttribute('aria-pressed', String(s.muted));
    this.muteBtn.classList.toggle('off', s.muted);
    this.volume.value = String(Math.round(s.voiceVolume * 100));
  }

  show(): void {
    this.el.hidden = false;
    this.el.querySelector<HTMLButtonElement>('[data-action="resume"]')?.focus();
  }

  hide(): void {
    this.el.hidden = true;
  }

  get visible(): boolean {
    return !this.el.hidden;
  }
}
