import { audio } from '../systems/AudioManager';
import { pronunciation } from '../systems/PronunciationManager';
import { settings } from '../systems/Settings';

/**
 * Layar Pengaturan (Tahap 8): matikan suara, atur volume pengucapan &
 * efek suara. Setiap perubahan langsung tersimpan dan bisa dicoba lewat
 * tombol uji di sebelahnya.
 */
export class SettingsScreen {
  readonly el: HTMLElement;

  constructor(onClose: () => void) {
    this.el = document.createElement('div');
    this.el.className = 'overlay settings-overlay';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Pengaturan');
    this.el.innerHTML = `
      <div class="wood-panel settings-panel">
        <div class="review-head">
          <h2 class="panel-title">PENGATURAN</h2>
          <button type="button" class="btn-close" aria-label="Tutup">✕</button>
        </div>
        <label class="set-row set-toggle">
          <input type="checkbox" data-set="muted" />
          <span>Matikan semua suara</span>
        </label>
        <div class="set-row">
          <label for="set-voice">Volume pengucapan</label>
          <input id="set-voice" type="range" min="0" max="100" step="5" data-set="voiceVolume" />
          <button type="button" class="btn btn-wood btn-mini" data-test="voice"><span>🔊 Tes</span></button>
        </div>
        <div class="set-row">
          <label for="set-sfx">Volume efek suara</label>
          <input id="set-sfx" type="range" min="0" max="100" step="5" data-set="sfxVolume" />
          <button type="button" class="btn btn-wood btn-mini" data-test="sfx"><span>🔊 Tes</span></button>
        </div>
        <p class="set-note"></p>
      </div>
    `;
    this.el.querySelector('.btn-close')!.addEventListener('click', onClose);

    const muted = this.el.querySelector<HTMLInputElement>('[data-set="muted"]')!;
    muted.addEventListener('change', () => {
      settings.set({ muted: muted.checked });
      if (!muted.checked) audio.play('click');
    });
    for (const key of ['voiceVolume', 'sfxVolume'] as const) {
      const slider = this.el.querySelector<HTMLInputElement>(`[data-set="${key}"]`)!;
      slider.addEventListener('input', () => settings.set({ [key]: Number(slider.value) / 100 }));
    }
    this.el.querySelector('[data-test="voice"]')!.addEventListener('click', () => void pronunciation.speak('hello'));
    this.el.querySelector('[data-test="sfx"]')!.addEventListener('click', () => audio.play('reward'));
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  hide(): void {
    this.el.hidden = true;
  }

  show(): void {
    const s = settings.get();
    this.el.querySelector<HTMLInputElement>('[data-set="muted"]')!.checked = s.muted;
    this.el.querySelector<HTMLInputElement>('[data-set="voiceVolume"]')!.value = String(Math.round(s.voiceVolume * 100));
    this.el.querySelector<HTMLInputElement>('[data-set="sfxVolume"]')!.value = String(Math.round(s.sfxVolume * 100));
    this.el.querySelector('.set-note')!.textContent = pronunciation.supported
      ? 'Pengucapan memakai suara bawaan browser (en-US).'
      : 'Browser ini tidak mendukung suara ucapan. Coba buka lewat Chrome.';
    this.el.hidden = false;
  }
}
