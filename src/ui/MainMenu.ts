import { GAME_SUBTITLE, GAME_TITLE, RULES } from '../config/GameConfig';
import { settings } from '../systems/Settings';
import { bus } from '../core/EventBus';
import { VOCABULARY } from '../data/vocabulary';
import { progress, wordStatus } from '../systems/ProgressStore';

/**
 * Menu Utama (Tahap 8) — layar pertama yang dilihat pemain.
 * Menampilkan ringkasan kemajuan lalu mengantar ke Peta Level, mode
 * latihan, Vocabulary Review, atau Pengaturan.
 */
export class MainMenu {
  readonly el: HTMLElement;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'overlay menu-overlay';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Menu utama');
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  hide(): void {
    this.el.hidden = true;
  }

  show(): void {
    const d = progress.get();
    const mastered = VOCABULARY.filter((w) => wordStatus(d.words[w.id]) === 'mastered').length;
    const bossesBeaten = Object.values(d.levels).filter((l) => l.bossCleared).length;

    this.el.innerHTML = `
      <div class="wood-panel menu-panel">
        <div class="menu-head">
        <h1 class="menu-title">${GAME_TITLE}</h1>
        <p class="menu-sub">${GAME_SUBTITLE}</p>
        <dl class="menu-stats">
          <div><dt>Level Terbuka</dt><dd>${d.unlocked}/${RULES.levelCount}</dd></div>
          <div><dt>Boss Dikalahkan</dt><dd>${bossesBeaten}/${RULES.levelCount}</dd></div>
          <div><dt>Kata Dikuasai</dt><dd>${mastered}/${VOCABULARY.length}</dd></div>
          <div><dt>Koin</dt><dd>🪙 ${d.coins}</dd></div>
        </dl>
        </div>
        <div class="menu-buttons">
          <button type="button" class="btn btn-green btn-big" data-act="play"><span>▶ MAIN</span></button>
          <button type="button" class="btn btn-wood" data-act="review"><span>📖 Vocabulary Review</span></button>
          <button type="button" class="btn btn-wood" data-act="practice"><span>🎯 Latihan Bebas</span></button>
          <button type="button" class="btn btn-wood" data-act="time"><span>⏱️ Time Challenge</span></button>
          <button type="button" class="btn btn-wood" data-act="voice"><span>🎤 Mode Suara: ${settings.get().answerMode === 'voice' ? 'NYALA' : 'MATI'}</span></button>
          <button type="button" class="btn btn-wood" data-act="settings"><span>⚙️ Pengaturan</span></button>
        </div>
      </div>
    `;
    const on = (act: string, fn: () => void) =>
      this.el.querySelector(`[data-act="${act}"]`)!.addEventListener('click', fn);
    on('play', () => bus.emit('levels:open', undefined));
    on('review', () => bus.emit('review:open', undefined));
    on('practice', () => bus.emit('game:start', { mode: 'practice' }));
    on('time', () => bus.emit('game:start', { mode: 'time' }));
    on('settings', () => bus.emit('settings:open', undefined));
    on('voice', () => {
      // Mode Suara: anak cukup MENGUCAPKAN jawabannya (tanpa membaca/mengetik).
      settings.set({ answerMode: settings.get().answerMode === 'voice' ? 'choice' : 'voice' });
      const label = this.el.querySelector('[data-act="voice"] span')!;
      label.textContent = `🎤 Mode Suara: ${settings.get().answerMode === 'voice' ? 'NYALA' : 'MATI'}`;
    });
    this.el.hidden = false;
    this.el.querySelector<HTMLButtonElement>('[data-act="play"]')?.focus();
  }
}
