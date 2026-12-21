import { settings, type Settings } from './Settings';

/**
 * Pengucapan kata bahasa Inggris (American English, en-US).
 *
 * Tahap ini memakai suara bawaan browser (Web Speech API). Jika kelak ada
 * rekaman audio, cukup tambahkan pemutar file di speak() tanpa mengubah
 * bagian game lain.
 *
 * CATATAN PENTING (bug umum di Android Chrome):
 * Banyak browser HP MENOLAK memutar suara dari speechSynthesis kalau
 * speak() dipanggil "belakangan" (setelah beberapa animasi/Promise selesai),
 * bukan LANGSUNG di dalam event sentuhan pemain. Ini mirip aturan autoplay
 * video. Perbaikannya: begitu pemain menyentuh layar PERTAMA KALI, kita
 * langsung memanggil speak() sekali (lewat unlock()) di dalam event
 * sentuhan itu sendiri. Setelah "kunci" ini terbuka, speak() berikutnya —
 * walau dipanggil dari dalam animasi async — akan tetap terdengar.
 *
 * Aturan lain:
 * - suara tidak boleh tumpang tindih (ucapan lama dihentikan dulu),
 * - jika browser tidak punya suara / audio gagal, game tetap berjalan,
 * - speak() selalu selesai (ada batas waktu), jadi game tidak pernah macet.
 */
const PREFERRED_VOICES = [/google us english/i, /samantha/i, /aria/i, /jenny/i, /zira/i, /alex/i, /en-us/i];
const MAX_WAIT_MS = 3000;

export class PronunciationManager {
  private readonly synth: SpeechSynthesis | null;
  private readonly settings: Settings;
  private voice: SpeechSynthesisVoice | null = null;
  private token = 0;
  private unlocked = false;

  constructor(s: Settings = settings) {
    this.settings = s;
    this.synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
    if (this.synth) {
      this.pickVoice();
      // Di Chrome/Android daftar suara dimuat belakangan.
      this.synth.addEventListener?.('voiceschanged', () => this.pickVoice());
    }
  }

  /** Browser mendukung pengucapan? */
  get supported(): boolean {
    return this.synth !== null;
  }

  private pickVoice(): void {
    try {
      const voices = this.synth?.getVoices() ?? [];
      const us = voices.filter((v) => v.lang.replace('_', '-').toLowerCase() === 'en-us');
      const pool = us.length ? us : voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
      for (const re of PREFERRED_VOICES) {
        const found = pool.find((v) => re.test(v.name) || re.test(v.lang));
        if (found) {
          this.voice = found;
          return;
        }
      }
      this.voice = pool[0] ?? null;
    } catch {
      this.voice = null;
    }
  }

  /**
   * HARUS dipanggil secara langsung (synchronous) di dalam event sentuhan
   * / klik pertama pemain — "membuka kunci" suara untuk sisa permainan.
   * Boleh dipanggil berkali-kali; setelah yang pertama berhasil, sisanya
   * tidak melakukan apa-apa.
   */
  unlock(): void {
    if (this.unlocked || !this.synth) return;
    this.unlocked = true;
    try {
      // Beberapa browser menjeda speechSynthesis saat tab baru dibuka.
      this.synth.resume();
      // Ucapan nyaris tak terdengar ini bukan untuk didengar pemain —
      // tujuannya hanya "membuka kunci" mesin suara dari dalam gestur
      // sentuhan asli, dan memaksa daftar suara (voices) ikut dimuat.
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0.01;
      u.onend = () => this.pickVoice();
      this.synth.speak(u);
    } catch {
      /* abaikan — game tetap berjalan tanpa suara */
    }
  }

  /** Hentikan ucapan yang sedang berjalan. */
  stop(): void {
    this.token++;
    try {
      this.synth?.cancel();
    } catch {
      /* abaikan */
    }
  }

  /**
   * Ucapkan kata. Promise selesai saat ucapan selesai, gagal, dimatikan,
   * atau setelah batas waktu — mana yang lebih dulu.
   */
  speak(text: string, lang = 'en-US', onFail?: () => void): Promise<void> {
    const s = this.settings.get();
    if (!this.synth || s.muted || s.voiceVolume <= 0) return Promise.resolve();
    this.stop();
    const my = ++this.token;
    return new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        resolve();
      };
      const fail = () => { if (!done && my === this.token) onFail?.(); finish(); };
      const timer = window.setTimeout(fail, MAX_WAIT_MS);
      try {
        if (this.synth!.paused) this.synth!.resume();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang;
        // Suara pilihan hanya untuk bahasa Inggris; bahasa lain dipilih browser.
        if (this.voice && lang === 'en-US') u.voice = this.voice;
        u.rate = 0.85; // sedikit pelan agar jelas untuk pelajar
        u.pitch = 1;
        u.volume = s.voiceVolume;
        u.onend = finish;
        u.onerror = fail;
        if (my !== this.token) return finish();
        this.synth!.speak(u);
      } catch {
        fail();
      }
    });
  }
}

export const pronunciation = new PronunciationManager();
