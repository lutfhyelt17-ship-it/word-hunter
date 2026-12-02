import { bus } from './EventBus';
import { computeLayout, type ArenaLayout } from './Layout';

/**
 * Viewport: mengukur layar, menghitung layout, dan memberi tahu game & UI.
 *
 * Kanvas digambar dalam piksel ASLI layar (devicePixelRatio) agar tajam di
 * HP, tetapi semua posisi game tetap memakai piksel CSS (lebih mudah).
 * DPR dibatasi 2 agar HP Android kelas menengah tetap lancar.
 */
export class Viewport {
  readonly dpr: number;
  cssWidth = 1;
  cssHeight = 1;
  layout: ArenaLayout;
  private frame = 0;

  constructor() {
    this.dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    this.measure();
    this.layout = computeLayout(this.cssWidth, this.cssHeight, this.safeTop());
    const schedule = () => {
      cancelAnimationFrame(this.frame);
      this.frame = requestAnimationFrame(() => this.update());
    };
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    window.visualViewport?.addEventListener('resize', schedule);
  }

  private measure(): void {
    const app = document.getElementById('app');
    this.cssWidth = Math.max(1, Math.round(app?.clientWidth || window.innerWidth));
    this.cssHeight = Math.max(1, Math.round(app?.clientHeight || window.innerHeight));
  }

  private safeTop(): number {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--safe-top-px');
    return Number.parseFloat(v) || 0;
  }

  /** Ukuran kanvas dalam piksel perangkat. */
  get deviceWidth(): number {
    return Math.round(this.cssWidth * this.dpr);
  }
  get deviceHeight(): number {
    return Math.round(this.cssHeight * this.dpr);
  }

  update(): void {
    const prevW = this.cssWidth;
    const prevH = this.cssHeight;
    this.measure();
    if (prevW === this.cssWidth && prevH === this.cssHeight && this.layout) return;
    this.layout = computeLayout(this.cssWidth, this.cssHeight, this.safeTop());
    bus.emit('viewport:resized', { viewport: this });
    bus.emit('layout:changed', this.layout);
  }
}
