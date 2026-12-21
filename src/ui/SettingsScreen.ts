import { ART_STYLE, saveArtStyle } from '../art/artStyle';
import { audio } from '../systems/AudioManager';
import { pronunciation } from '../systems/PronunciationManager';
import { settings } from '../systems/Settings';
import { voice } from '../systems/VoiceRecognizer';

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
        <label class="set-row set-toggle">
          <input type="checkbox" data-set="voiceMode" />
          <span>🎤 Mode Suara: jawab dengan berbicara (untuk anak yang belum bisa membaca)</span>
        </label>
        <p class="set-note set-voice-note"></p>
        <label class="set-row set-toggle"><input type="checkbox" data-set="quick"><span>Animasi ringkas · kurangi gerakan dan percepat soal</span></label>
        <label class="set-row set-toggle">
          <input type="checkbox" data-set="readPrompt" />
          <span>🗣️ Bacakan soal (Bahasa Indonesia) saat soal muncul</span>
        </label>
        <div class="set-row">
          <label for="set-style">Gaya gambar</label>
          <select id="set-style" data-set="artStyle">
            <option value="faceless">Tanpa wajah (baru)</option>
            <option value="classic">Klasik (katak & berwajah)</option>
          </select>
        </div>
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
    const voiceMode = this.el.querySelector<HTMLInputElement>('[data-set="voiceMode"]')!;
    voiceMode.addEventListener('change', () => {
      settings.set({ answerMode: voiceMode.checked ? 'voice' : 'choice' });
      // Jika browser tidak mendukung, pengaturan otomatis dikembalikan.
      voiceMode.checked = settings.get().answerMode === 'voice';
    });
    const quick = this.el.querySelector<HTMLInputElement>('[data-set="quick"]')!;
    quick.onchange = () => settings.set({quick:quick.checked});
    const readPrompt = this.el.querySelector<HTMLInputElement>('[data-set="readPrompt"]')!;
    readPrompt.addEventListener('change', () => settings.set({ readPrompt: readPrompt.checked }));
    const style = this.el.querySelector<HTMLSelectElement>('[data-set="artStyle"]')!;
    style.addEventListener('change', () => {
      // Gambar dibuat saat game dimuat → ganti gaya = muat ulang halaman
      // (progres & pengaturan tetap tersimpan).
      saveArtStyle(style.value === 'classic' ? 'classic' : 'faceless');
      location.replace(location.pathname);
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
    this.el.querySelector<HTMLInputElement>('[data-set="quick"]')!.checked=s.quick;
    this.el.querySelector<HTMLInputElement>('[data-set="muted"]')!.checked = s.muted;
    this.el.querySelector<HTMLInputElement>('[data-set="voiceVolume"]')!.value = String(Math.round(s.voiceVolume * 100));
    this.el.querySelector<HTMLInputElement>('[data-set="sfxVolume"]')!.value = String(Math.round(s.sfxVolume * 100));
    this.el.querySelector<HTMLInputElement>('[data-set="voiceMode"]')!.checked = s.answerMode === 'voice';
    this.el.querySelector<HTMLInputElement>('[data-set="readPrompt"]')!.checked = s.readPrompt;
    this.el.querySelector<HTMLSelectElement>('[data-set="artStyle"]')!.value = ART_STYLE;
    this.el.querySelector('.set-voice-note')!.textContent = voice.supported
      ? 'Butuh izin mikrofon. Suara dikenali oleh layanan pengenal suara milik browser (mis. Google di Chrome); game ini tidak merekam atau menyimpan suara.'
      : 'Browser ini belum mendukung pengenalan suara. Buka lewat Chrome (Android / komputer).';
    this.el.querySelector('.set-note:not(.set-voice-note)')!.textContent = pronunciation.supported
      ? 'Pengucapan memakai suara bawaan browser (en-US).'
      : 'Browser ini tidak mendukung suara ucapan. Coba buka lewat Chrome.';
    this.el.hidden = false;
  }
}
