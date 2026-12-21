import { SaveStorage, storage as defaultStorage } from '../core/Storage';

/** Pengaturan pemain (tersimpan di LocalStorage). */
export interface SettingsData {
  /** Matikan semua suara. */
  muted: boolean;
  /** Volume pengucapan kata (0–1). */
  voiceVolume: number;
  /** Volume efek suara (0–1) — dipakai mulai Tahap 8. */
  sfxVolume: number;
  /** Volume musik (0–1) — dipakai mulai Tahap 8. */
  musicVolume: number;
  /** Cara menjawab: 'choice' = pilih tombol (klasik), 'voice' = ucapkan jawabannya. */
  answerMode: AnswerMode;
  /** Bacakan soal dalam Bahasa Indonesia di mode pilihan tombol (untuk anak yang belum lancar membaca). */
  readPrompt: boolean;
  quick: boolean;
}

export type AnswerMode = 'choice' | 'voice';

export const DEFAULT_SETTINGS: SettingsData = { muted: false, voiceVolume: 1, sfxVolume: 0.8, musicVolume: 0.5, answerMode: 'choice', readPrompt: true, quick: false };

const clamp01 = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d);

export class Settings {
  private static readonly KEY = 'settings';
  private readonly storage: SaveStorage;
  private data: SettingsData;
  private listeners = new Set<(s: SettingsData) => void>();

  constructor(storage: SaveStorage = defaultStorage) {
    this.storage = storage;
    const raw = storage.load<Partial<SettingsData> | null>(Settings.KEY, null) ?? {};
    this.data = {
      muted: typeof raw.muted === 'boolean' ? raw.muted : DEFAULT_SETTINGS.muted,
      voiceVolume: clamp01(raw.voiceVolume, DEFAULT_SETTINGS.voiceVolume),
      sfxVolume: clamp01(raw.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
      musicVolume: clamp01(raw.musicVolume, DEFAULT_SETTINGS.musicVolume),
      answerMode: raw.answerMode === 'voice' ? 'voice' : 'choice',
      quick: raw.quick === true,
      readPrompt: typeof raw.readPrompt === 'boolean' ? raw.readPrompt : DEFAULT_SETTINGS.readPrompt,
    };
  }

  get(): Readonly<SettingsData> {
    return this.data;
  }

  set(patch: Partial<SettingsData>): void {
    this.data = { ...this.data, ...patch };
    this.storage.save(Settings.KEY, this.data);
    this.listeners.forEach((fn) => fn(this.data));
  }

  onChange(fn: (s: SettingsData) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}

export const settings = new Settings();
