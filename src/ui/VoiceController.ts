import { bus } from '../core/EventBus';
import { pronunciation } from '../systems/PronunciationManager';
import { settings } from '../systems/Settings';
import { voice as defaultRecognizer, type VoiceRecognizer } from '../systems/VoiceRecognizer';
import type { ChoicePanel } from './ChoicePanel';

/**
 * MODE SUARA untuk anak yang belum bisa membaca/mengetik.
 *
 * Alur satu soal:
 *  1. gambar muncul → game mengucapkan kata Indonesia ("Kucing") dengan
 *     suara, supaya anak tahu apa yang diminta tanpa membaca,
 *  2. anak mengetuk 🎤 (soal berikutnya mikrofon otomatis menyala) dan
 *     mengucapkan kata bahasa Inggrisnya,
 *  3. ucapan dikirim ke ArenaScene ('voice:heard') yang memeriksa benar/salah,
 *  4. belum cocok → "Dengarkan lalu ulangi": kata Inggris yang benar
 *     diucapkan, lalu anak mencoba lagi.
 *
 * Mikrofon TIDAK menyala saat game sedang menembak, dijeda, atau saat
 * suara game sendiri sedang berbunyi (supaya tidak mendengar dirinya sendiri).
 */
export class VoiceController {
  private readonly panel: ChoicePanel;
  private readonly rec: VoiceRecognizer;
  private readonly notify: (html: string) => void;
  /** Soal sudah siap & sudah selesai "dibacakan"; boleh mendengarkan. */
  private armed = false;
  private busy = true;
  private paused = false;
  private listening = false;
  /** Sudah pernah mendengar sekali → izin mikrofon aman, boleh otomatis. */
  private primed = false;
  private prompt: string | null = null;
  private token = 0;

  constructor(panel: ChoicePanel, rec: VoiceRecognizer = defaultRecognizer, notify: (html: string) => void = () => {}) {
    this.panel = panel;
    this.rec = rec;
    this.notify = notify;

    this.panel.onVoice(
      () => this.onMicTap(),
      () => settings.set({ answerMode: 'choice' }),
    );
    settings.onChange(() => this.applyMode());
    this.applyMode(true);

    bus.on('question:shown', ({ indonesian }) => this.onQuestion(indonesian));
    bus.on('voice:retry', ({ english }) => void this.onRetry(english));
    bus.on('hunter:busy', ({ busy }) => {
      this.busy = busy;
      if (busy) this.stopListening();
      else this.tryStart();
    });
    bus.on('game:pause', () => {
      this.paused = true;
      this.stopListening();
    });
    bus.on('game:resume', () => {
      this.paused = false;
      this.tryStart();
    });
    bus.on('session:start', () => this.reset());
    bus.on('session:end', () => this.reset());
    bus.on('menu:open', () => this.reset());
  }

  /** Mode suara aktif? (pengaturan = suara DAN browser mendukung) */
  get active(): boolean {
    return this.panel.voiceMode;
  }

  /** Terapkan pengaturan; jika browser tidak mendukung, kembali ke pilihan tombol. */
  private applyMode(initial = false): void {
    const want = settings.get().answerMode === 'voice';
    const ok = want && this.rec.supported;
    if (want && !ok) {
      settings.set({ answerMode: 'choice' });
      this.notify('<b>Mode Suara belum bisa</b><br><small>Browser ini tidak mendukung pengenalan suara. Pakai Chrome di Android/komputer.</small>');
      return;
    }
    if (ok === this.panel.voiceMode && !initial) return;
    this.panel.setMode(ok ? 'voice' : 'choice');
    this.reset();
  }

  private reset(): void {
    this.stopListening();
    this.armed = false;
    this.prompt = null;
    this.panel.setReplay(null, null);
    if (this.active) this.panel.setMicState('idle');
  }

  private stopListening(): void {
    this.token++;
    this.listening = false;
    this.rec.abort();
    if (this.active) this.panel.setMicState('idle');
  }

  /** Soal baru: bacakan kata Indonesia lalu siap mendengarkan. */
  private onQuestion(indonesian: string): void {
    if (!this.active) return;
    this.prompt = indonesian;
    this.armed = false;
    this.panel.setMicState('idle');
    this.panel.say(VOICE_PROMPT);
    this.panel.setReplay(indonesian, () => void this.sayPrompt());
    void this.sayPrompt();
  }

  private async sayPrompt(): Promise<void> {
    const word = this.prompt;
    if (!word) return;
    this.stopListening();
    this.armed = false;
    const my = this.token;
    await pronunciation.speak(word, 'id-ID');
    if (my !== this.token || word !== this.prompt) return;
    this.armed = true;
    this.tryStart();
  }

  /** Ucapan belum cocok: perdengarkan kata yang benar, lalu coba lagi. */
  private async onRetry(english: string): Promise<void> {
    if (!this.active) return;
    this.stopListening();
    this.armed = false;
    this.panel.say('Hampir! Dengarkan lalu ulangi 🎤', 'bad', 2600);
    this.panel.shake();
    const my = this.token;
    await pronunciation.speak(english);
    if (my !== this.token) return;
    this.armed = true;
    this.tryStart();
  }

  private onMicTap(): void {
    if (!this.active || this.busy || this.paused) return;
    pronunciation.stop();
    this.armed = true;
    // Ketukan manual selalu memulai (membatalkan dengar yang sedang jalan).
    this.listening = false;
    void this.start();
  }

  private tryStart(): void {
    if (!this.active || !this.armed || this.busy || this.paused || this.listening || !this.primed) return;
    void this.start();
  }

  private async start(): Promise<void> {
    if (this.busy || this.paused) return;
    this.token++;
    const my = this.token;
    this.armed = false;
    this.listening = true;
    this.panel.setMicState('listening');
    const result = await this.rec.listen('en-US');
    if (my !== this.token) return; // dibatalkan (dijeda / soal berganti)
    this.listening = false;

    switch (result.status) {
      case 'heard':
        this.primed = true;
        this.panel.setMicState('thinking');
        bus.emit('voice:heard', { transcripts: result.transcripts });
        break;
      case 'silence':
        this.primed = true;
        this.panel.setMicState('idle', 'Tidak terdengar. Ketuk 🎤 lalu ucapkan lagi ya');
        break;
      case 'denied':
        this.panel.setMicState('blocked', 'Mikrofon belum diizinkan. Izinkan mikrofon di browser, atau pakai tombol pilihan.');
        break;
      case 'aborted':
        this.panel.setMicState('idle');
        break;
      default:
        this.panel.setMicState('blocked', 'Mikrofon / pengenal suara tidak tersedia. Pakai tombol pilihan saja.');
    }
  }
}

const VOICE_PROMPT = 'Ucapkan dalam bahasa Inggris!';
