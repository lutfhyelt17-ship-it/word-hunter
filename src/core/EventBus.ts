import type { ArenaLayout } from './Layout';
import type { Viewport } from './Viewport';
import type { GameMode, SessionState, SessionSummary } from '../systems/GameSession';
import type { RecordResult } from '../systems/ProgressStore';

/**
 * EventBus: "papan pengumuman" kecil agar bagian game (Phaser) dan bagian UI
 * (HTML) bisa saling mengirim pesan tanpa saling bergantung langsung.
 *
 * Contoh: UI mengirim 'answer:submit' → game memeriksa jawaban →
 * game mengirim 'score:changed' → HUD memperbarui angka skor.
 */
export type Listener<T> = (payload: T) => void;

export class EventBus<Events extends Record<string, unknown>> {
  private listeners = new Map<keyof Events, Set<Listener<never>>>();

  on<K extends keyof Events>(event: K, fn: Listener<Events[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn as Listener<never>);
    return () => this.off(event, fn);
  }

  off<K extends keyof Events>(event: K, fn: Listener<Events[K]>): void {
    this.listeners.get(event)?.delete(fn as Listener<never>);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of [...set]) {
      try {
        (fn as Listener<Events[K]>)(payload);
      } catch (err) {
        // Satu listener yang error tidak boleh membuat seluruh game macet.
        console.error(`[EventBus] listener untuk "${String(event)}" error:`, err);
      }
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

/** Daftar event yang dipakai game. Akan bertambah di fase berikutnya. */
export interface GameEvents extends Record<string, unknown> {
  'game:ready': { width: number; height: number };
  'viewport:resized': { viewport: Viewport };
  'layout:changed': ArenaLayout;
  /** Pemain menyentuh salah satu dari 4 pilihan (ID kata). */
  'answer:choose': { id: string };
  /** Soal baru siap: kata Indonesia + 4 pilihan (urutan tampil). */
  'question:shown': { indonesian: string; choices: Array<{ id: string; label: string }> };
  /** Hasil pilihan, untuk mewarnai tombol. retry = boleh mencoba lagi (Practice). */
  'answer:result': { chosenId: string; correctId: string; correct: boolean; retry: boolean };
  /** Target hancur → tampilkan & ucapkan kata bahasa Inggris. */
  'word:reveal': { english: string; indonesian: string; x: number; y: number };
  'word:revealEnd': void;
  'game:pause': void;
  'game:resume': void;
  /** Karakter sedang beranimasi menembak → panel jawaban dikunci. */
  'hunter:busy': { busy: boolean };
  /** Proyektil mengenai target (x,y = titik tabrakan, piksel CSS). crit = Critical Hit Boss (-2 HP). */
  'shot:hit': { x: number; y: number; points: number; bonus: number; streak: number; boardTop: number; crit?: boolean };
  /** Proyektil tidak mengenai apa pun (seharusnya tidak terjadi). */
  'shot:miss': void;
  /** Alat uji animasi (Phase 3): jalankan satu animasi karakter. */
  'debug:anim': { name: string };
  /** Target baru tampil (kata Indonesia ditampilkan juga di UI). */
  'target:shown': { indonesian: string };

  /** UI meminta permainan baru dimulai (langsung, tanpa LearnScreen/BossIntro). */
  'game:start': { mode: GameMode; levelId?: number; practice?: boolean };
  /** Mode Level dipilih → tampilkan LearnScreen (10 kata) dulu sebelum Hunt. */
  'level:preview': { levelId: number };
  /** Vocabulary Hunt level ini selesai → tampilkan BossIntro sebelum Boss Battle. */
  'boss:preview': { levelId: number };
  /** Boss Battle: pemain salah/telat menjawab → Boss menyerang balik. */
  'boss:attack': void;
  /** Buka layar Vocabulary Review. */
  'review:open': void;
  /** Buka Menu Utama (Tahap 8). */
  'menu:open': void;
  /** Buka Peta Level (Tahap 8). */
  'levels:open': void;
  /** Buka Pengaturan suara (Tahap 8). */
  'settings:open': void;
  /** Permainan baru sudah dimulai di arena. */
  'session:start': { mode: GameMode; levelId: number | null; levelName: string | null; goal: number | null };
  /** Nilai HUD berubah (skor, nyawa, waktu, dll.). */
  'session:state': SessionState;
  /** Jawaban SALAH (benar → 'shot:hit'). correctAnswer hanya diisi di Practice. */
  'answer:wrong': { x: number; y: number; lostLife: boolean; correctAnswer: string | null };
  /** Practice: lewati kata. */
  'practice:skip': void;
  /** MODE SUARA: pemain selesai bicara; berisi alternatif hasil dengar. */
  'voice:heard': { transcripts: string[] };
  /** MODE SUARA: ucapan belum cocok → beri kesempatan ulang (tanpa hukuman). */
  'voice:retry': { english: string; heard: string };
  /** Permainan selesai. */
  'session:end': { summary: SessionSummary; record: RecordResult };
}

/** Satu EventBus bersama untuk seluruh aplikasi. */
export const bus = new EventBus<GameEvents>();
