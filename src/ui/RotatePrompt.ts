/**
 * RotatePrompt: gameplay WORD HUNTER dirancang LANDSCAPE (16:9).
 *
 * Di HP/tablet (layar sentuh) yang sedang tegak saat permainan berjalan,
 * muncul layar "Putar perangkatmu". Pemain bisa:
 *   • memutar HP → layar ini hilang sendiri & permainan lanjut;
 *   • menekan "Layar penuh mendatar" → browser yang mendukung (Chrome
 *     Android) langsung mengunci layar ke landscape;
 *   • menekan "Tetap main tegak" → memakai layout tegak alternatif.
 */
export function isTouchDevice(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}

export function isPortraitScreen(): boolean {
  return window.innerHeight > window.innerWidth;
}

/**
 * Coba masuk layar penuh lalu kunci orientasi ke landscape. Harus
 * dipanggil di dalam sentuhan pemain. Diam-diam gagal di browser yang
 * tidak mendukung (mis. Safari iPhone) — RotatePrompt tetap jadi cadangan.
 */
export async function requestLandscape(): Promise<boolean> {
  if (!isTouchDevice()) return false;
  try {
    const doc = document.documentElement;
    if (!document.fullscreenElement && doc.requestFullscreen) {
      await doc.requestFullscreen({ navigationUI: 'hide' });
    }
    const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    if (orientation?.lock) await orientation.lock('landscape');
    return true;
  } catch {
    return false;
  }
}

export class RotatePrompt {
  readonly el: HTMLElement;
  /** Pemain memilih tetap bermain tegak (berlaku sampai halaman dimuat ulang). */
  private allowPortrait = false;
  private shown = false;
  private readonly isPlaying: () => boolean;
  private readonly onChange: (shown: boolean) => void;

  constructor(isPlaying: () => boolean, onChange: (shown: boolean) => void) {
    this.isPlaying = isPlaying;
    this.onChange = onChange;
    this.el = document.createElement('div');
    this.el.className = 'overlay rotate-overlay';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Putar perangkat');
    this.el.innerHTML = `
      <div class="rotate-box">
        <div class="rotate-phone" aria-hidden="true"><span></span></div>
        <h2 class="rotate-title">Putar HP-mu!</h2>
        <p class="rotate-text">WORD HUNTER paling seru dimainkan <b>mendatar (landscape)</b>.</p>
        <button type="button" class="btn btn-shoot rotate-full">🔄 Main mendatar</button>
        <button type="button" class="btn btn-wood btn-mini rotate-keep">Tetap main tegak</button>
      </div>
    `;
    this.el.querySelector('.rotate-full')!.addEventListener('click', () => {
      void requestLandscape().then(() => this.refresh());
    });
    this.el.querySelector('.rotate-keep')!.addEventListener('click', () => {
      this.allowPortrait = true;
      this.refresh();
    });
    const later = () => window.setTimeout(() => this.refresh(), 250);
    window.addEventListener('orientationchange', later);
    window.addEventListener('resize', () => this.refresh());
  }

  get visible(): boolean {
    return this.shown;
  }

  /** Hitung ulang apakah layar ini perlu tampil. */
  refresh(): void {
    const show = !this.allowPortrait && isTouchDevice() && isPortraitScreen() && this.isPlaying();
    if (show === this.shown) return;
    this.shown = show;
    this.el.hidden = !show;
    this.onChange(show);
  }
}
