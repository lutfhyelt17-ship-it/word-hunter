import { getBoss } from '../data/bosses';
import { getBossSvgMarkup } from '../art/bossArt';

/**
 * BossHud — ditampilkan di bawah HUD utama SELAMA Boss Battle berlangsung:
 * potret kecil Boss, bar HP, dan bar waktu per soal (disembunyikan saat
 * Practice Boss karena tidak ada batas waktu).
 */
export class BossHud {
  readonly el: HTMLElement;
  private readonly hpFill: HTMLElement;
  private readonly hpLabel: HTMLElement;
  private readonly timeFill: HTMLElement;
  private readonly timeRow: HTMLElement;
  private readonly portrait: HTMLElement;
  private readonly name: HTMLElement;
  private readonly progress: HTMLElement;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'boss-hud';
    this.el.hidden = true;
    this.el.innerHTML = `
      <div class="boss-hud-portrait"></div>
      <div class="boss-hud-info">
        <div class="boss-hud-top"><span class="boss-hud-name"></span><span class="boss-progress"></span></div>
        <div class="boss-hp-bar"><div class="boss-hp-fill"></div><span class="boss-hp-label"></span></div>
        <div class="boss-time-row"><div class="boss-time-bar"><div class="boss-time-fill"></div></div></div>
      </div>
    `;
    this.portrait = this.el.querySelector('.boss-hud-portrait')!;
    this.name = this.el.querySelector('.boss-hud-name')!;
    this.progress = this.el.querySelector('.boss-progress')!;
    this.hpFill = this.el.querySelector('.boss-hp-fill')!;
    this.hpLabel = this.el.querySelector('.boss-hp-label')!;
    this.timeRow = this.el.querySelector('.boss-time-row')!;
    this.timeFill = this.el.querySelector('.boss-time-fill')!;
  }

  show(levelId: number): void {
    const boss = getBoss(levelId);
    this.portrait.innerHTML = getBossSvgMarkup(boss.icon) ?? '';
    this.name.textContent = boss.name;
    this.el.hidden = false;
  }

  hide(): void {
    this.el.hidden = true;
  }

  /** Progres soal, mis. "12/30". */
  setProgress(no: number, total: number | null): void {
    this.progress.textContent = total ? `Soal ${Math.min(no, total)}/${total}` : '';
  }

  update(hp: number, maxHp: number, timeLeft: number | null, timeLimit: number | null): void {
    const pct = maxHp > 0 ? Math.max(0, Math.min(100, (hp / maxHp) * 100)) : 0;
    this.hpFill.style.width = `${pct}%`;
    this.hpLabel.textContent = `${hp} / ${maxHp} HP`;
    this.el.classList.toggle('low', pct <= 30);
    this.hpLabel.textContent += pct > 0 && pct <= 30 ? ' · FASE AKHIR' : '';
    this.timeRow.hidden = timeLimit === null;
    if (timeLimit !== null && timeLeft !== null) {
      const tpct = Math.max(0, Math.min(100, (timeLeft / timeLimit) * 100));
      this.timeFill.style.width = `${tpct}%`;
      this.timeFill.classList.toggle('danger', tpct <= 30);
    }
  }

  /** Boss kena pukul — animasi kedip singkat pada potret. */
  flashHit(crit: boolean): void {
    this.portrait.classList.remove('hit', 'crit');
    void this.portrait.offsetWidth;
    this.portrait.classList.add(crit ? 'crit' : 'hit');
  }

  /** Boss menyerang balik (pemain salah/telat) — potret berguncang. */
  flashAttack(): void {
    this.el.classList.remove('attack');
    void this.el.offsetWidth;
    this.el.classList.add('attack');
  }
}
