/**
 * Pembungkus aman untuk LocalStorage.
 *
 * LocalStorage bisa gagal (mode penyamaran, penyimpanan penuh, diblokir
 * browser). Kelas ini memastikan game tetap berjalan walaupun penyimpanan
 * tidak tersedia — data hanya tidak tersimpan permanen.
 */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Penyimpanan cadangan di memori bila LocalStorage tidak bisa dipakai. */
export class MemoryStore implements KeyValueStore {
  private data = new Map<string, string>();
  getItem(key: string) {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

function detectStore(): KeyValueStore {
  try {
    const ls = globalThis.localStorage;
    if (!ls) return new MemoryStore();
    const probe = '__wh_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    return new MemoryStore();
  }
}

export class SaveStorage {
  /** Versi format data. Naikkan jika struktur data berubah. */
  static readonly SCHEMA_VERSION = 1;

  private readonly store: KeyValueStore;
  private readonly prefix: string;

  constructor(store: KeyValueStore = detectStore(), prefix = 'wordhunter:') {
    this.store = store;
    this.prefix = prefix;
  }

  load<T>(key: string, fallback: T): T {
    try {
      const raw = this.store.getItem(this.prefix + key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw) as { v: number; data: T };
      if (!parsed || parsed.v !== SaveStorage.SCHEMA_VERSION) return fallback;
      return parsed.data;
    } catch {
      return fallback; // data rusak → pakai nilai awal
    }
  }

  save<T>(key: string, data: T): boolean {
    try {
      this.store.setItem(
        this.prefix + key,
        JSON.stringify({ v: SaveStorage.SCHEMA_VERSION, data }),
      );
      return true;
    } catch {
      return false;
    }
  }

  remove(key: string): void {
    try {
      this.store.removeItem(this.prefix + key);
    } catch {
      /* abaikan */
    }
  }
}

export const storage = new SaveStorage();
