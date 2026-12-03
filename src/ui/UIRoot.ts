import { bus } from '../core/EventBus';
import type { ArenaLayout } from '../core/Layout';
import { AnimTester } from './AnimTester';
import { AnswerPanel } from './AnswerPanel';
import { Hud } from './Hud';
import { PauseOverlay } from './PauseOverlay';
import { Toast } from './Toast';

/**
 * UIRoot: lapisan UI HTML di atas kanvas game.
 * HTML dipakai untuk UI karena input asli memunculkan keyboard HP, teks
 * selalu tajam, dan tombol mudah dibuat besar & responsif.
 */
export class UIRoot {
  readonly root: HTMLElement;
  readonly hud: Hud;
  readonly answer: AnswerPanel;
  readonly pause: PauseOverlay;
  readonly toast: Toast;

  constructor(rootId = 'ui-root') {
    const el = document.getElementById(rootId);
    if (!el) throw new Error(`Elemen #${rootId} tidak ditemukan di index.html`);
    this.root = el;
    this.root.innerHTML = '';

    this.hud = new Hud(() => this.setPaused(true));
    this.answer = new AnswerPanel();
    this.toast = new Toast();
    this.pause = new PauseOverlay(() => this.setPaused(false));
    this.root.append(this.hud.el, this.toast.el, new AnimTester().el, this.answer.el, this.pause.el);

    bus.on('layout:changed', (L) => this.applyLayout(L));
    // Sementara (sampai Phase 4–5): jawaban apa pun memicu animasi tembak.
    bus.on('answer:submit', ({ text }) => {
      this.toast.show(`🎯 <b>${escapeHtml(text.trim())}</b><br><small>Proyektil dibuat di Phase 4 · cek jawaban di Phase 5</small>`);
      this.answer.clear();
    });
    bus.on('hunter:busy', ({ busy }) => this.answer.setEnabled(!busy));

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.setPaused(!this.pause.visible);
    });
    // Pindah aplikasi / kunci layar → otomatis pause.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.setPaused(true);
    });
  }

  setPaused(paused: boolean): void {
    if (paused === this.pause.visible) return;
    if (paused) {
      this.answer.input.blur();
      this.pause.show();
      bus.emit('game:pause', undefined);
    } else {
      this.pause.hide();
      bus.emit('game:resume', undefined);
    }
  }

  applyLayout(L: ArenaLayout): void {
    const s = this.root.style;
    s.setProperty('--ground-y', `${L.groundY}px`);
    s.setProperty('--panel-top', `${L.panelTop}px`);
    s.setProperty('--hud-h', `${L.hudHeight}px`);
    this.root.dataset.orientation = L.orientation;
    this.root.dataset.panel = L.panelMode;
    this.root.classList.toggle('compact', L.compact);
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
