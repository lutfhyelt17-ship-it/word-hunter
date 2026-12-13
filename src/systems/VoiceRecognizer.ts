/**
 * Pembungkus Web Speech API (SpeechRecognition) untuk MODE SUARA.
 *
 * - Browser yang mendukung: Chrome / Edge (Android & desktop), Safari sebagian.
 *   Firefox TIDAK mendukung → game otomatis kembali ke mode pilihan tombol.
 * - Perlu HTTPS (GitHub Pages sudah HTTPS) dan izin mikrofon dari pemain.
 * - Audio diproses oleh layanan pengenal suara milik browser (mis. Google
 *   pada Chrome). Game ini sendiri TIDAK merekam atau menyimpan suara.
 *
 * Semua kegagalan dikembalikan sebagai status — tidak pernah melempar
 * error — sehingga game tidak bisa macet karena mikrofon.
 */

export type ListenStatus = 'heard' | 'silence' | 'denied' | 'unsupported' | 'error' | 'aborted';

export interface ListenResult {
  status: ListenStatus;
  /** Alternatif hasil dengar, urutan paling yakin dulu. */
  transcripts: string[];
}

/** Bentuk minimal SpeechRecognition (tipe bawaan TypeScript belum lengkap). */
export interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string; confidence?: number }> & { isFinal?: boolean }>;
}

export type RecognitionFactory = () => RecognitionLike | null;

export const defaultRecognitionFactory: RecognitionFactory = () => {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => RecognitionLike) | undefined;
  return Ctor ? new Ctor() : null;
};

const MAX_LISTEN_MS = 7000;

export class VoiceRecognizer {
  private readonly factory: RecognitionFactory;
  private current: RecognitionLike | null = null;
  private finishCurrent: ((r: ListenResult) => void) | null = null;

  constructor(factory: RecognitionFactory = defaultRecognitionFactory) {
    this.factory = factory;
  }

  /** Browser punya SpeechRecognition? */
  get supported(): boolean {
    try {
      return this.factory() !== null;
    } catch {
      return false;
    }
  }

  get listening(): boolean {
    return this.current !== null;
  }

  /** Dengarkan satu ucapan. Selalu selesai (ada batas waktu). */
  listen(lang = 'en-US', maxMs = MAX_LISTEN_MS): Promise<ListenResult> {
    this.abort();
    return new Promise<ListenResult>((resolve) => {
      let rec: RecognitionLike | null = null;
      try {
        rec = this.factory();
      } catch {
        rec = null;
      }
      if (!rec) return resolve({ status: 'unsupported', transcripts: [] });

      const transcripts: string[] = [];
      let status: ListenStatus | null = null;
      let done = false;
      const finish = (r: ListenResult) => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        if (this.current === rec) this.current = null;
        this.finishCurrent = null;
        resolve(r);
      };
      const timer = window.setTimeout(() => {
        try {
          rec!.stop();
        } catch {
          /* abaikan */
        }
        // Jika onend tak kunjung datang, selesaikan sendiri.
        window.setTimeout(() => finish({ status: transcripts.length ? 'heard' : 'silence', transcripts }), 600);
      }, maxMs);

      rec.lang = lang;
      rec.continuous = false;
      rec.interimResults = false;
      rec.maxAlternatives = 5;
      rec.onresult = (e) => {
        for (let i = 0; i < e.results.length; i++) {
          const res = e.results[i]!;
          for (let j = 0; j < res.length; j++) {
            const t = res[j]?.transcript?.trim();
            if (t) transcripts.push(t);
          }
        }
        status = 'heard';
      };
      rec.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') status = 'denied';
        else if (e.error === 'no-speech') status = status ?? 'silence';
        else if (e.error === 'aborted') status = status ?? 'aborted';
        else status = status ?? 'error';
      };
      rec.onend = () => finish({ status: transcripts.length ? 'heard' : (status ?? 'silence'), transcripts });

      this.current = rec;
      this.finishCurrent = finish;
      try {
        rec.start();
      } catch {
        finish({ status: 'error', transcripts: [] });
      }
    });
  }

  /** Batalkan pendengaran yang sedang berjalan. */
  abort(): void {
    const rec = this.current;
    const fin = this.finishCurrent;
    if (!rec) return;
    try {
      rec.onresult = rec.onerror = rec.onend = null;
      rec.abort();
    } catch {
      /* abaikan */
    }
    this.current = null;
    fin?.({ status: 'aborted', transcripts: [] });
  }
}

export const voice = new VoiceRecognizer();
