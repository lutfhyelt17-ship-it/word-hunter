import { GAME_TITLE, RULES } from '../config/GameConfig';
import { settings } from '../systems/Settings';
import { pronunciation } from '../systems/PronunciationManager';
import { ICON } from './icons';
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
    this.el.style.setProperty('--forest', 'url("' + new URL('./paint/forest.webp',document.baseURI).href + '")');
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
      <img class="hunter-cover" src="./paint/hero.webp" alt="">
      <div class="menu-panel lexoria-home">
        <div class="menu-head">
          <div class="home-brand">
            <p class="home-kicker">PETUALANGAN KOSAKATA</p>
            <h1 class="menu-title">${GAME_TITLE}</h1>
            <p class="menu-sub">The Lost Crystals of Lexoria</p>
            <p class="home-story">Jelajahi 10 dunia, kuasai kata baru, dan kumpulkan kristal pengetahuan.</p>
          </div>
          <dl class="menu-stats">
            <div><dt>Wilayah</dt><dd>${d.unlocked}/${RULES.levelCount}</dd></div>
            <div><dt>Kristal</dt><dd>◆ ${bossesBeaten}/${RULES.levelCount}</dd></div>
            <div><dt>Kata dikuasai</dt><dd>${mastered}/${VOCABULARY.length}</dd></div>
            <div><dt>Koin</dt><dd>${ICON.coin} ${d.coins}</dd></div>
          </dl>
          <div class="home-progress" role="progressbar" aria-label="Kata dikuasai" aria-valuenow="${mastered}" aria-valuemin="0" aria-valuemax="${VOCABULARY.length}"><span style="width:${mastered / VOCABULARY.length * 100}%"></span></div>
        </div>
        <div class="menu-buttons menu-tiles">
          <button type="button" class="btn btn-green btn-big" data-act="play" data-say="Ayo main!">${ICON.play}<span>${d.unlocked > 1 ? 'LANJUT PETUALANGAN' : 'MULAI PETUALANGAN'}</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="review" data-say="Ulang kosakata"><i class="tile-ic" aria-hidden="true">📖</i><span>Word Book</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="practice" data-say="Latihan bebas"><i class="tile-ic" aria-hidden="true">${ICON.target}</i><span>Latihan Bebas</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="time" data-say="Tantangan waktu"><i class="tile-ic" aria-hidden="true">${ICON.stopwatch}</i><span>Tantangan Waktu</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="voice" data-say="Mode suara"><i class="tile-ic" aria-hidden="true">🎤</i><span>Mode Suara: ${settings.get().answerMode === 'voice' ? 'NYALA' : 'MATI'}</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="settings" data-say="Pengaturan"><i class="tile-ic" aria-hidden="true">⚙️</i><span>Pengaturan</span></button>
        </div>
      </div>
    `;
    // Setiap tombol membacakan namanya (Bahasa Indonesia) — untuk anak yang
    // belum bisa membaca (Google "Building for kids": suara + gambar + teks).
    const on = (act: string, fn: () => void) => {
      const btn = this.el.querySelector<HTMLElement>(`[data-act="${act}"]`)!;
      btn.addEventListener('click', () => {
        const say = btn.dataset.say;
        if (say && !settings.get().muted) void pronunciation.speak(say, 'id-ID');
        fn();
      });
    };
    on('play', () => bus.emit('levels:open', undefined));
    on('review', () => bus.emit('review:open', undefined));
    on('practice', () => bus.emit('game:start', { mode: 'practice' }));
    on('time', () => bus.emit('game:start', { mode: 'time' }));
    on('settings', () => bus.emit('settings:open', undefined));
    on('voice', () => {
      // Mode Suara: anak cukup MENGUCAPKAN jawabannya (tanpa membaca/mengetik).
      settings.set({ answerMode: settings.get().answerMode === 'voice' ? 'choice' : 'voice' });
      const label = this.el.querySelector('[data-act="voice"] span')!;
      label.textContent = `Mode Suara: ${settings.get().answerMode === 'voice' ? 'NYALA' : 'MATI'}`;
    });
    this.el.hidden = false;
    this.el.querySelector<HTMLButtonElement>('[data-act="play"]')?.focus();
  }
}
