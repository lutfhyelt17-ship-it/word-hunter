import { bus } from '../core/EventBus';
import { pronunciation } from '../systems/PronunciationManager';
import { settings } from '../systems/Settings';

/**
 * PromptReader: di mode PILIHAN TOMBOL, bacakan soal dalam Bahasa Indonesia
 * ("Kucing. Apa bahasa Inggrisnya?") setiap soal baru muncul.
 *
 * Dasar: panduan Google "Building for kids" — gabungkan suara, gambar, dan
 * teks karena banyak anak kecil belum bisa membaca. Mode Suara sudah punya
 * pembaca sendiri (VoiceController), jadi di sana kelas ini diam.
 */
export class PromptReader {
  private last = '';

  /** canSpeak: hanya membaca saat benar-benar bermain (bukan arena latar di belakang menu). */
  private readonly canSpeak: () => boolean;

  constructor(canSpeak: () => boolean = () => true) {
    this.canSpeak = canSpeak;
    bus.on('question:shown', ({ indonesian }) => this.read(indonesian));
    bus.on('session:end', () => (this.last = ''));
  }

  private read(indonesian: string): void {
    const s = settings.get();
    if (s.answerMode !== 'choice' || !s.readPrompt || s.muted || !this.canSpeak()) return;
    this.last = indonesian;
    void pronunciation.speak(`${indonesian}. Apa bahasa Inggrisnya?`, 'id-ID');
  }

  /** Ulangi soal terakhir (dipakai tombol speaker bila belum ada kata untuk diputar). */
  repeat(): void {
    if (this.last) void pronunciation.speak(`${this.last}. Apa bahasa Inggrisnya?`, 'id-ID');
  }
}
