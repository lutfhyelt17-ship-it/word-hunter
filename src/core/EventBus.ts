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
  'layout:changed': { orientation: 'landscape' | 'portrait'; width: number; height: number };
  /** Hanya untuk uji fondasi Phase 1: tombol UI → reaksi di arena. */
  'debug:ping': { source: string };
  'debug:pong': { count: number };
}

/** Satu EventBus bersama untuk seluruh aplikasi. */
export const bus = new EventBus<GameEvents>();
