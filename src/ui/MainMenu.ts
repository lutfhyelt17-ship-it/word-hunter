import {camp} from './Camp';
import {model} from '../art/wardrobe';
import { training } from './Training';
import { rank } from '../systems/Rank';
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

  private help(): void {
    pronunciation.stop();
    this.el.innerHTML = `<section class="quest hunter-guide" aria-label="Cara bermain">
      <header><button id="guide-back">‹ Menu</button><strong>Cara Bermain</strong></header>
      <h2>Petualangan pertamamu</h2>
      <ol>
        <li><strong>Pelajari 10 kata.</strong> Buka Peta Lexoria, pilih Wild Forest, lalu sentuh gambar atau speaker untuk mendengar kata.</li>
        <li><strong>Hunt.</strong> Pilih jawaban bahasa Inggris yang sesuai. Jawaban benar mengisi skor dan XP. Setelah salah, dengarkan jawaban yang benar.</li>
        <li><strong>Boss Battle.</strong> Jawab tepat untuk mengurangi HP boss. Tiga jawaban benar beruntun memicu serangan kritis. Menang untuk membuka wilayah berikutnya.</li>
        <li><strong>Latihan tanpa tekanan.</strong> Coba Misi Kata, Word Book, atau Practice Boss tanpa batas waktu soal.</li>
        <li><strong>Kumpulkan hadiah.</strong> Klaim misi Harian dan gunakan koin di Toko. Kemajuan tersimpan di perangkat ini.</li>
      </ol>
      <p>Gunakan Pengaturan untuk mengatur suara dan kecepatan animasi. Mode suara membutuhkan dukungan mikrofon browser.</p>
      <button id="guide-play">Buka peta petualangan</button>
    </section>`;
    this.el.querySelector<HTMLButtonElement>('#guide-back')!.onclick = () => this.show();
    this.el.querySelector<HTMLButtonElement>('#guide-play')!.onclick = () => bus.emit('levels:open', undefined);
    this.el.querySelector<HTMLButtonElement>('#guide-back')!.focus();
  }

  show(): void {
    const d = progress.get();
    this.el.classList.toggle('quick-mode',settings.get().quick);
    const stats = rank(d);
    const mastered = VOCABULARY.filter((w) => wordStatus(d.words[w.id]) === 'mastered').length;
    const bossesBeaten = Object.values(d.levels).filter((l) => l.bossCleared).length;

    this.el.innerHTML = `
      <img class="hunter-cover" src="./paint/hero.webp" alt="">
      <div class="menu-panel lexoria-home">
        <div class="menu-head">
          <div class="home-brand">
            <p class="home-kicker">HUNTER LV ${stats.level} · ${stats.xp} XP · AKURASI ${stats.accuracy}</p>
            <h1 class="menu-title">${GAME_TITLE}</h1>
            <p class="menu-sub">The Lost Crystals of Lexoria</p>
            <p class="home-story">${stats.remaining} XP menuju level ${stats.level+1} · 10 XP per jawaban benar</p>
          </div>
          <dl class="menu-stats">
            <div><dt>Wilayah</dt><dd>${d.unlocked}/${RULES.levelCount}</dd></div>
            <div><dt>Kristal</dt><dd>◆ ${bossesBeaten}/${RULES.levelCount}</dd></div>
            <div><dt>Kata dikuasai</dt><dd>${mastered}/${VOCABULARY.length}</dd></div>
            <div><dt>Koin</dt><dd>${ICON.coin} ${d.coins}</dd></div>
          </dl>
          <div class="home-progress" role="progressbar" aria-label="XP level ini" aria-valuenow="${stats.xp%200}" aria-valuemin="0" aria-valuemax="200"><span style="width:${stats.xp%200/2}%"></span></div>
        </div>
        <div class="menu-buttons menu-tiles">
          <button type="button" class="btn btn-green btn-big" data-act="play" data-say="Ayo main!">${ICON.play}<span>${d.unlocked > 1 ? 'LANJUT PETUALANGAN' : 'MULAI PETUALANGAN'}</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="training"><i class="tile-ic">${ICON.star}</i><span>Misi Kata</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="review" data-say="Ulang kosakata"><i class="tile-ic" aria-hidden="true"><svg viewBox="0 0 32 32" fill="#fee6a3" stroke="#152e27" stroke-width="2"><path d="M16 8Q9 3 2 6V26Q9 23 16 28Q23 23 30 26V6Q23 3 16 8V28"/></svg></i><span>Word Book</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="practice" data-say="Latihan bebas"><i class="tile-ic" aria-hidden="true">${ICON.target}</i><span>Latihan Bebas</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="time" data-say="Tantangan waktu"><i class="tile-ic" aria-hidden="true">${ICON.stopwatch}</i><span>Tantangan Waktu</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="shop"><i class="tile-ic">${ICON.coin}</i><span>Toko</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="daily"><i class="tile-ic">${ICON.crosshair}</i><span>Harian</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="awards"><i class="tile-ic">${ICON.star}</i><span>Lencana</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="voice" data-say="Mode suara"><i class="tile-ic" aria-hidden="true">${ICON.speaker}</i><span>Mode Suara: ${settings.get().answerMode === 'voice' ? 'NYALA' : 'MATI'}</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="help"><i class="tile-ic">?</i><span>Cara Bermain</span></button>
          <button type="button" class="btn btn-wood menu-tile" data-act="settings" data-say="Pengaturan"><i class="tile-ic" aria-hidden="true"><svg viewBox="0 0 32 32" stroke="#ffd984" stroke-width="3" fill="#265b50"><path d="M3 9H29M3 23H29"/><circle cx="10" cy="9" r="4"/><circle cx="22" cy="23" r="4"/></svg></i><span>Pengaturan</span></button>
        </div>
      </div>
    `;
    model(this.el,d.rewards.worn);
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
    for(const key of ['shop','daily','awards'])on(key,()=>camp(this.el,key,()=>this.show()));
    on('help', () => this.help());
    on('play', () => bus.emit('levels:open', undefined));
    on('training', () => training(this.el,()=>this.show()));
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
