import { settings, type Settings } from './Settings';

/**
 * Efek suara WORD HUNTER (Tahap 8).
 *
 * Suaranya DIBANGKITKAN langsung oleh browser (Web Audio API), bukan file
 * MP3 — jadi tidak ada file besar yang perlu diunduh dan game tetap ringan
 * di HP. Tiap efek hanyalah beberapa nada pendek dengan bentuk gelombang
 * berbeda.
 *
 * Aturan yang dijaga:
 * - AudioContext baru dibuat saat sentuhan pertama pemain (aturan autoplay),
 * - kalau browser tidak mendukung Web Audio, game tetap berjalan tanpa suara,
 * - volume mengikuti Settings (sfxVolume / muted) dan bisa diubah kapan saja.
 */
type Wave = OscillatorType;

interface Note {
  /** Frekuensi awal (Hz). */
  freq: number;
  /** Frekuensi akhir — untuk bunyi "meluncur". Kosong = tetap. */
  to?: number;
  /** Mulai berbunyi setelah sekian detik. */
  at?: number;
  /** Panjang nada (detik). */
  dur?: number;
  wave?: Wave;
  /** Kenyaringan relatif 0–1. */
  gain?: number;
}

const SOUNDS = {
  /** Tombol ditekan. */
  click: [{ freq: 520, to: 680, dur: 0.07, wave: 'triangle', gain: 0.5 }],
  /** Tembakan pemburu. */
  shoot: [
    { freq: 880, to: 180, dur: 0.14, wave: 'sawtooth', gain: 0.5 },
    { freq: 220, to: 90, dur: 0.12, wave: 'square', gain: 0.25 },
  ],
  /** Proyektil mengenai target. */
  hit: [
    { freq: 420, to: 120, dur: 0.16, wave: 'square', gain: 0.5 },
    { freq: 1200, to: 400, dur: 0.1, wave: 'triangle', gain: 0.3 },
  ],
  /** Critical Hit (-2 HP). */
  crit: [
    { freq: 300, to: 90, dur: 0.26, wave: 'sawtooth', gain: 0.6 },
    { freq: 1400, to: 600, dur: 0.18, wave: 'square', gain: 0.35 },
    { freq: 900, to: 1600, at: 0.08, dur: 0.18, wave: 'triangle', gain: 0.3 },
  ],
  /** Jawaban salah. */
  wrong: [
    { freq: 300, to: 160, dur: 0.22, wave: 'sawtooth', gain: 0.45 },
    { freq: 150, to: 80, at: 0.1, dur: 0.24, wave: 'square', gain: 0.35 },
  ],
  /** Boss menyerang balik. */
  bossAttack: [
    { freq: 180, to: 60, dur: 0.34, wave: 'sawtooth', gain: 0.55 },
    { freq: 90, to: 50, at: 0.05, dur: 0.3, wave: 'square', gain: 0.4 },
  ],
  /** Menang. */
  win: [
    { freq: 523, dur: 0.13, wave: 'triangle', gain: 0.5 },
    { freq: 659, at: 0.12, dur: 0.13, wave: 'triangle', gain: 0.5 },
    { freq: 784, at: 0.24, dur: 0.13, wave: 'triangle', gain: 0.5 },
    { freq: 1047, at: 0.36, dur: 0.3, wave: 'triangle', gain: 0.55 },
  ],
  /** Kalah. */
  lose: [
    { freq: 440, dur: 0.16, wave: 'triangle', gain: 0.45 },
    { freq: 349, at: 0.15, dur: 0.16, wave: 'triangle', gain: 0.45 },
    { freq: 262, at: 0.3, dur: 0.4, wave: 'triangle', gain: 0.45 },
  ],
  /** Lencana / level baru terbuka. */
  reward: [
    { freq: 784, dur: 0.1, wave: 'sine', gain: 0.45 },
    { freq: 1047, at: 0.09, dur: 0.1, wave: 'sine', gain: 0.45 },
    { freq: 1319, at: 0.18, dur: 0.24, wave: 'sine', gain: 0.5 },
  ],
} satisfies Record<string, Note[]>;

export type SoundName = keyof typeof SOUNDS;

export class AudioManager {
  private readonly settings: Settings;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private broken = false;

  constructor(s: Settings = settings) {
    this.settings = s;
    s.onChange(() => this.applyVolume());
  }

  /**
   * Dipanggil pada sentuhan pertama pemain. Browser HP hanya mengizinkan
   * audio dinyalakan dari dalam gestur asli pemain.
   */
  unlock(): void {
    if (this.ctx || this.broken) return;
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) {
        this.broken = true;
        return;
      }
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.applyVolume();
      void this.ctx.resume();
    } catch {
      this.broken = true;
    }
  }

  private applyVolume(): void {
    if (!this.master || !this.ctx) return;
    const s = this.settings.get();
    const vol = s.muted ? 0 : s.sfxVolume;
    this.master.gain.setTargetAtTime(vol * 0.5, this.ctx.currentTime, 0.01);
  }

  /** Mainkan satu efek suara. Aman dipanggil kapan saja. */
  play(name: SoundName): void {
    const s = this.settings.get();
    if (s.muted || s.sfxVolume <= 0 || this.broken) return;
    this.unlock();
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    if (ctx.state === 'suspended') void ctx.resume();

    const now = ctx.currentTime;
    const notes: Note[] = SOUNDS[name];
    for (const note of notes) {
      const at = now + (note.at ?? 0);
      const dur = note.dur ?? 0.15;
      const osc = ctx.createOscillator();
      osc.type = note.wave ?? 'sine';
      osc.frequency.setValueAtTime(note.freq, at);
      if (note.to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, note.to), at + dur);

      // Amplop sederhana: naik cepat lalu meredup, supaya tidak "klik".
      const gain = ctx.createGain();
      const peak = note.gain ?? 0.4;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(peak, at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);

      osc.connect(gain).connect(master);
      osc.start(at);
      osc.stop(at + dur + 0.02);
    }
  }
}

export const audio = new AudioManager();
