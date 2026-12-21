import { bossCategoryLabel, bossQuestionCount, bossTimeLimit, getBoss } from '../data/bosses';
import { getBossSvgMarkup } from '../art/bossArt';
import { wordsUpTo } from '../data/vocabulary';
import { ICON } from './icons';

/**
 * BossIntro — Tahap 6: layar perkenalan Boss sebelum Boss Battle dimulai.
 * Menampilkan potret, nama, jumlah HP (= jumlah soal), dan opsi
 * "Practice Boss" (latihan tanpa batas waktu per soal).
 */
export class BossIntro {
  readonly el: HTMLElement;
  private onStart: ((practice: boolean) => void) | null = null;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'overlay boss-intro-overlay';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Perkenalan Boss');
    this.el.innerHTML = `
      <div class="wood-panel boss-intro-panel">
        <h2 class="panel-title">BOSS BATTLE!</h2>
        <div class="boss-portrait"></div>
        <h3 class="boss-name"></h3>
        <p class="boss-category"></p>
        <p class="boss-quote"></p>
        <div class="boss-hp-preview">❤️ <span class="boss-hp-count"></span> HP</div>
        <p class="boss-brief"></p>
        <label class="boss-practice">
          <input type="checkbox" class="boss-practice-check" />
          <span>Practice Boss (latihan, tanpa batas waktu per soal)</span>
        </label>
        <button type="button" class="btn btn-shoot boss-start">${ICON.play}<span>MULAI BOSS BATTLE</span></button>
      </div>
    `;
    this.el.querySelector('.boss-start')!.addEventListener('click', () => {
      const practice = this.el.querySelector<HTMLInputElement>('.boss-practice-check')!.checked;
      this.onStart?.(practice);
    });
  }

  show(levelId: number, onStart: (practice: boolean) => void): void {
    this.onStart = onStart;
    const boss = getBoss(levelId);
    this.el.querySelector('.boss-portrait')!.innerHTML = getBossSvgMarkup(boss.icon) ?? '';
    this.el.querySelector('.boss-name')!.textContent = `${boss.name} — Level ${levelId}`;
    this.el.querySelector('.boss-category')!.textContent = bossCategoryLabel(boss);
    this.el.querySelector('.boss-quote')!.textContent = `"${boss.quote}"`;
    // HP Boss = jumlah soal pertandingan ini (bukan seluruh bank kosakata).
    const questions = Math.min(bossQuestionCount(levelId), wordsUpTo(levelId).length);
    this.el.querySelector('.boss-hp-count')!.textContent = String(questions);
    this.el.querySelector('.boss-brief')!.textContent =
      `${questions} soal diambil dari ${wordsUpTo(levelId).length} kata Level 1–${levelId}. Waktu ${bossTimeLimit(levelId, false)} detik per soal. ` +
      'Tiga jawaban benar beruntun memberi serangan ganda. Di fase akhir, baca kata dahulu sebelum gambar muncul.';
    this.el.querySelector<HTMLInputElement>('.boss-practice-check')!.checked = false;
    this.el.hidden = false;
  }

  hide(): void {
    this.el.hidden = true;
  }

  get visible(): boolean {
    return !this.el.hidden;
  }
}
