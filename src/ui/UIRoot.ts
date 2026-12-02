import { GAME_SUBTITLE, GAME_TITLE, GAME_VERSION } from '../config/GameConfig';
import { bus } from '../core/EventBus';

/**
 * UIRoot: mengelola lapisan UI berbasis HTML di atas kanvas game.
 *
 * Kenapa HTML untuk UI? Karena:
 * - Kotak input jawaban HTML asli langsung memunculkan keyboard HP.
 * - Teks HTML selalu tajam di semua ukuran layar.
 * - Tombol mudah dibuat besar, responsif, dan mudah diakses.
 *
 * Di Phase 1 UIRoot hanya menampilkan panel status fondasi.
 */
export class UIRoot {
  private root: HTMLElement;

  constructor(rootId = 'ui-root') {
    const el = document.getElementById(rootId);
    if (!el) throw new Error(`Elemen #${rootId} tidak ditemukan di index.html`);
    this.root = el;
  }

  mountFoundationCheck(): void {
    this.root.innerHTML = `
      <section class="phase-card" aria-live="polite">
        <h1 class="logo">${GAME_TITLE}</h1>
        <p class="subtitle">${GAME_SUBTITLE}</p>
        <ul class="checks">
          <li data-check="engine">⏳ Mesin game (Phaser)</li>
          <li data-check="layout">⏳ Layout responsif</li>
          <li data-check="bridge">⏳ Koneksi UI ↔ Game</li>
          <li data-check="storage">⏳ Penyimpanan (LocalStorage)</li>
        </ul>
        <button type="button" class="btn btn-shoot" data-action="ping">TES KONEKSI</button>
        <p class="meta">Phase 1 – Fondasi · v${GAME_VERSION}</p>
      </section>
    `;

    this.root.querySelector<HTMLButtonElement>('[data-action="ping"]')!
      .addEventListener('click', () => bus.emit('debug:ping', { source: 'ui' }));

    bus.on('game:ready', () => this.setCheck('engine', true, 'Mesin game (Phaser) berjalan'));
    bus.on('layout:changed', ({ orientation, width, height }) =>
      this.setCheck(
        'layout',
        true,
        `Layout: ${orientation === 'landscape' ? 'Landscape' : 'Portrait'} ${Math.round(width)}×${Math.round(height)}`,
      ),
    );
    bus.on('debug:pong', ({ count }) =>
      this.setCheck('bridge', true, `Koneksi UI ↔ Game OK (${count}×)`),
    );
  }

  setCheck(key: string, ok: boolean, text: string): void {
    const li = this.root.querySelector<HTMLLIElement>(`[data-check="${key}"]`);
    if (!li) return;
    li.textContent = `${ok ? '✅' : '❌'} ${text}`;
    li.classList.toggle('ok', ok);
    li.classList.toggle('fail', !ok);
  }
}
