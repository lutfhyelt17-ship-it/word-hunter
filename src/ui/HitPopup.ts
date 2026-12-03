/**
 * Tulisan "PERFECT HIT! +10 POINTS" bergaya komik yang muncul di atas
 * target saat terkena tembakan. Koordinat dunia game = piksel CSS, jadi
 * posisi bisa langsung dipakai di HTML.
 */
const BURST = `<svg class="hit-burst" viewBox="-110 -80 220 160" aria-hidden="true">
  <path d="M0 -76 L18 -46 L52 -66 L48 -30 L96 -34 L66 -6 L104 18 L62 26 L80 62 L40 46 L24 78 L0 50 L-24 78 L-40 46 L-80 62 L-62 26 L-104 18 L-66 -6 L-96 -34 L-48 -30 L-52 -66 L-18 -46 Z"
    fill="#ff8a1f" stroke="#2b1a0e" stroke-width="5" stroke-linejoin="round"/>
  <path d="M0 -58 L14 -34 L40 -50 L37 -22 L74 -26 L51 -4 L80 14 L48 20 L62 48 L31 36 L18 60 L0 39 L-18 60 L-31 36 L-62 48 L-48 20 L-80 14 L-51 -4 L-74 -26 L-37 -22 L-40 -50 L-14 -34 Z"
    fill="#ffd23f"/>
</svg>`;

export class HitPopup {
  private readonly root: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  show(x: number, y: number, points: number, streak = 0, crit = false): void {
    const el = document.createElement('div');
    el.className = crit ? 'hit-popup crit-popup' : 'hit-popup';
    el.setAttribute('role', 'status');
    const combo = streak >= 3 ? `<span class="hit-streak">🔥 ${streak}x STREAK!</span>` : '';
    const title = crit ? 'CRITICAL<br>HIT!' : 'PERFECT<br>HIT!';
    el.innerHTML = `${BURST}<span class="hit-title">${title}</span><span class="hit-points">+${points} POINTS</span>${combo}`;
    this.place(el, x, y);
  }

  /** "WRONG ANSWER" merah. Di Practice ditambah jawaban yang benar. */
  showWrong(x: number, y: number, lostLife: boolean, correctAnswer: string | null): void {
    const el = document.createElement('div');
    el.className = 'hit-popup wrong-popup';
    el.setAttribute('role', 'alert');
    const life = lostLife ? '<i class="wrong-life">−1 ❤</i>' : '';
    const extra = correctAnswer
      ? `<span class="wrong-answer">Jawaban: <b></b>${life}</span>`
      : life
        ? `<span class="wrong-answer">${life}</span>`
        : '';
    el.innerHTML = `<span class="wrong-title">WRONG<br>ANSWER!</span>${extra}`;
    if (correctAnswer) el.querySelector('.wrong-answer b')!.textContent = correctAnswer.toUpperCase();
    this.place(el, x, y, correctAnswer ? 3200 : 2000);
  }

  private place(el: HTMLElement, x: number, y: number, life = 2000): void {
    // Jaga agar tetap di dalam layar (terutama HP tegak, target di kanan).
    const w = this.root.clientWidth;
    const half = Math.min(120, w * 0.3);
    const cx = Math.max(half + 8, Math.min(w - half - 8, x));
    const cy = Math.max(110, y);
    el.style.left = `${cx}px`;
    el.style.top = `${cy}px`;
    this.root.append(el);
    el.addEventListener('animationend', (e) => {
      if (e.animationName === 'hit-out') el.remove();
    });
    // Cadangan bila animasi dimatikan (prefers-reduced-motion).
    window.setTimeout(() => el.remove(), life);
  }
}
