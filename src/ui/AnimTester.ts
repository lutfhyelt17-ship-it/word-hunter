import { RULES } from '../config/GameConfig';
import { bus } from '../core/EventBus';
import { progress } from '../systems/ProgressStore';

/**
 * Panel uji SEMENTARA (akan diganti Main Menu & Mode Selection di Phase 9):
 * - 🎮 Mode: pilih Practice / Time Challenge / Level 1–10.
 * - 🎬 Animasi: memutar setiap animasi karakter.
 */
const ANIMS: Array<[string, string]> = [
  ['idle', 'Idle'],
  ['aim', 'Aim'],
  ['happy', 'Happy'],
  ['sad', 'Sad'],
  ['victory', 'Victory'],
  ['defeat', 'Defeat'],
];

export class AnimTester {
  readonly el: HTMLElement;
  private modeList: HTMLElement;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'anim-tester';
    this.el.innerHTML = `
      <div class="dev-toggles">
        <button type="button" class="anim-toggle" data-open="mode-list" aria-expanded="false">🎮 Mode</button>
        <button type="button" class="anim-toggle" data-open="anim-list" aria-expanded="false">🎬 Animasi</button>
        <button type="button" class="anim-toggle" data-act="review">📖 Review</button>
      </div>
      <div class="anim-list" id="mode-list" hidden></div>
      <div class="anim-list" id="anim-list" hidden>
        ${ANIMS.map(([k, label]) => `<button type="button" data-anim="${k}">${label}</button>`).join('')}
      </div>
    `;
    this.modeList = this.el.querySelector<HTMLElement>('#mode-list')!;
    this.el.querySelectorAll<HTMLButtonElement>('[data-open]').forEach((toggle) => {
      toggle.addEventListener('click', () => {
        const list = this.el.querySelector<HTMLElement>(`#${toggle.dataset.open}`)!;
        const open = list.hidden;
        this.el.querySelectorAll<HTMLElement>('.anim-list').forEach((l) => (l.hidden = true));
        this.el.querySelectorAll('[data-open]').forEach((t) => t.setAttribute('aria-expanded', 'false'));
        if (open) {
          if (list === this.modeList) this.renderModes();
          list.hidden = false;
          toggle.setAttribute('aria-expanded', 'true');
        }
      });
    });
    this.el.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-act="review"]')) {
        this.el.querySelectorAll<HTMLElement>('.anim-list').forEach((l) => (l.hidden = true));
        this.el.querySelectorAll('[data-open]').forEach((t) => t.setAttribute('aria-expanded', 'false'));
        bus.emit('review:open', undefined);
        return;
      }
      const btn = target.closest<HTMLButtonElement>('[data-anim],[data-mode]');
      if (!btn || btn.disabled) return;
      if (btn.dataset.anim) {
        this.el.querySelectorAll('.active').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        bus.emit('debug:anim', { name: btn.dataset.anim });
        return;
      }
      const mode = btn.dataset.mode as 'practice' | 'time' | 'level' | 'boss';
      const levelId = btn.dataset.level ? Number(btn.dataset.level) : undefined;
      this.modeList.hidden = true;
      if (mode === 'level' && levelId !== undefined) bus.emit('level:preview', { levelId });
      else if (mode === 'boss' && levelId !== undefined) bus.emit('boss:preview', { levelId });
      else bus.emit('game:start', { mode, levelId });
    });
  }

  private renderModes(): void {
    const levels = Array.from({ length: RULES.levelCount }, (_, i) => i + 1)
      .map((id) => {
        const open = progress.isUnlocked(id);
        const lvl = progress.get().levels[String(id)];
        const stars = lvl?.stars ?? 0;
        const huntBtn = `<button type="button" data-mode="level" data-level="${id}" ${open ? '' : 'disabled'}>
          ${open ? '' : '🔒 '}Lv ${id}${stars ? ` ${'★'.repeat(stars)}` : ''}</button>`;
        const bossBtn = `<button type="button" class="dev-boss-btn" data-mode="boss" data-level="${id}" ${open ? '' : 'disabled'}>
          👹 Boss ${id}${lvl?.bossCleared ? ' ✓' : ''}</button>`;
        return huntBtn + bossBtn;
      })
      .join('');
    this.modeList.innerHTML = `
      <button type="button" data-mode="practice">Practice</button>
      <button type="button" data-mode="time">Time 60s</button>
      ${levels}`;
  }
}
