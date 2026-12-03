import { bus } from '../core/EventBus';

/**
 * Alat uji animasi (sementara, Phase 3).
 * Tombol kecil 🎬 membuka deretan tombol untuk memutar setiap animasi.
 * Akan dihapus saat menu & mode permainan selesai (Phase 9).
 */
const ANIMS: Array<[string, string]> = [
  ['idle', 'Idle'],
  ['aim', 'Aim'],
  ['shoot', 'Shoot'],
  ['happy', 'Happy'],
  ['sad', 'Sad'],
  ['victory', 'Victory'],
  ['defeat', 'Defeat'],
];

export class AnimTester {
  readonly el: HTMLElement;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'anim-tester';
    this.el.innerHTML = `
      <button type="button" class="anim-toggle" aria-expanded="false" aria-controls="anim-list">🎬 Tes Animasi</button>
      <div class="anim-list" id="anim-list" hidden>
        ${ANIMS.map(([k, label]) => `<button type="button" data-anim="${k}">${label}</button>`).join('')}
      </div>
    `;
    const toggle = this.el.querySelector<HTMLButtonElement>('.anim-toggle')!;
    const list = this.el.querySelector<HTMLElement>('.anim-list')!;
    toggle.addEventListener('click', () => {
      list.hidden = !list.hidden;
      toggle.setAttribute('aria-expanded', String(!list.hidden));
    });
    list.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-anim]');
      if (!btn) return;
      list.querySelectorAll('.active').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      bus.emit('debug:anim', { name: btn.dataset.anim! });
    });
  }
}
