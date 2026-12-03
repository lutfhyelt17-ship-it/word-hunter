import { bus } from '../core/EventBus';
import type { ArenaLayout } from '../core/Layout';
import { getBoss } from '../data/bosses';
import { AnimTester } from './AnimTester';
import { BossHud } from './BossHud';
import { BossIntro } from './BossIntro';
import { ChoicePanel } from './ChoicePanel';
import { WordReveal } from './WordReveal';
import { pronunciation } from '../systems/PronunciationManager';
import { HitPopup } from './HitPopup';
import { LearnScreen } from './LearnScreen';
import { Hud } from './Hud';
import { PauseOverlay } from './PauseOverlay';
import { ResultPanel } from './ResultPanel';
import { Toast } from './Toast';
import { VocabularyReviewScreen } from './VocabularyReviewScreen';

/**
 * UIRoot: lapisan UI HTML di atas kanvas game.
 * HTML dipakai untuk UI karena input asli memunculkan keyboard HP, teks
 * selalu tajam, dan tombol mudah dibuat besar & responsif.
 */
export class UIRoot {
  readonly root: HTMLElement;
  readonly hud: Hud;
  readonly answer: ChoicePanel;
  readonly reveal: WordReveal;
  readonly pause: PauseOverlay;
  readonly toast: Toast;
  readonly result: ResultPanel;
  readonly learn: LearnScreen;
  readonly bossIntro: BossIntro;
  readonly bossHud: BossHud;
  readonly review: VocabularyReviewScreen;

  constructor(rootId = 'ui-root') {
    const el = document.getElementById(rootId);
    if (!el) throw new Error(`Elemen #${rootId} tidak ditemukan di index.html`);
    this.root = el;
    this.root.innerHTML = '';

    this.hud = new Hud(() => this.setPaused(true));
    this.bossHud = new BossHud();
    this.answer = new ChoicePanel();
    this.reveal = new WordReveal();
    this.toast = new Toast();
    this.pause = new PauseOverlay(() => this.setPaused(false));
    this.result = new ResultPanel((mode, levelId) => {
      // Level Adventure selalu lewat LearnScreen dulu (ulang lihat 10 kata
      // level ini) sebelum Vocabulary Hunt baru dimulai. Boss selalu lewat
      // BossIntro dulu (opsi Practice Boss) sebelum pertarungan dimulai.
      if (mode === 'level' && levelId !== undefined) bus.emit('level:preview', { levelId });
      else if (mode === 'boss' && levelId !== undefined) bus.emit('boss:preview', { levelId });
      else bus.emit('game:start', { mode, levelId });
    });
    this.learn = new LearnScreen();
    this.bossIntro = new BossIntro();
    this.review = new VocabularyReviewScreen(() => this.review.hide());
    this.root.append(
      this.hud.el,
      this.bossHud.el,
      this.toast.el,
      new AnimTester().el,
      this.reveal.el,
      this.answer.el,
      this.pause.el,
      this.result.el,
      this.learn.el,
      this.bossIntro.el,
      this.review.el,
    );

    let currentBoss: ReturnType<typeof getBoss> | null = null;

    bus.on('layout:changed', (L) => this.applyLayout(L));
    const popup = new HitPopup(this.root);
    bus.on('question:shown', ({ choices }) => this.answer.setChoices(choices));
    bus.on('answer:result', ({ chosenId, correctId, correct, retry }) =>
      this.answer.showResult(chosenId, correctId, correct, retry),
    );
    bus.on('word:reveal', ({ english, indonesian, x, y }) => {
      const say = () => void pronunciation.speak(english);
      this.reveal.show(english, indonesian, x, y, say);
      this.answer.setReplay(english, say);
    });
    bus.on('word:revealEnd', () => this.reveal.hide());
    bus.on('shot:hit', ({ x, boardTop, points, streak, crit }) => {
      popup.show(x + 40, boardTop + 10, points, streak, crit);
      if (currentBoss) this.bossHud.flashHit(!!crit);
    });
    bus.on('answer:wrong', ({ x, y, lostLife, correctAnswer }) => {
      popup.showWrong(x, y + 10, lostLife, correctAnswer);
      this.answer.shake();
    });
    bus.on('boss:attack', () => {
      this.bossHud.flashAttack();
      if (currentBoss) this.toast.show(`<b>💥 ${currentBoss.name} menyerang balik!</b>`, 1600);
    });
    bus.on('review:open', () => this.review.show());

    bus.on('game:start', () => {
      this.result.hide();
      this.pause.hide();
      this.learn.hide();
      this.bossIntro.hide();
    });
    bus.on('level:preview', ({ levelId }) => {
      this.result.hide();
      this.pause.hide();
      this.learn.show(levelId, () => bus.emit('game:start', { mode: 'level', levelId }));
    });
    bus.on('boss:preview', ({ levelId }) => {
      this.result.hide();
      this.pause.hide();
      this.bossIntro.show(levelId, (practice) => bus.emit('game:start', { mode: 'boss', levelId, practice }));
    });
    bus.on('session:start', ({ mode, levelId, goal }) => {
      this.result.hide();
      this.reveal.hide();
      this.answer.setChoices([]);
      this.answer.setReplay(null, null);
      this.answer.setSkipVisible(mode === 'practice');
      currentBoss = mode === 'boss' && levelId !== null ? getBoss(levelId) : null;
      if (currentBoss) this.bossHud.show(currentBoss.levelId);
      else this.bossHud.hide();
      this.hud.set({
        levelLabel: mode === 'level' ? 'LEVEL' : mode === 'boss' ? 'BOSS' : 'MODE',
        levelValue: mode === 'level' || mode === 'boss' ? String(levelId) : mode === 'time' ? 'TIME' : 'PRACTICE',
        goal: mode === 'boss' || goal === null ? null : `0/${goal}`,
      });
      const msg =
        mode === 'practice'
          ? '<b>Practice</b><br><small>Tanpa waktu & tanpa kehilangan nyawa. Boleh lewati kata.</small>'
          : mode === 'time'
            ? '<b>Time Challenge</b><br><small>Jawab sebanyak mungkin dalam 60 detik!</small>'
            : mode === 'boss'
              ? `<b>${currentBoss?.name}</b><br><small>"${currentBoss?.quote}"</small>`
              : `<b>Level ${levelId}</b><br><small>Tembak ${goal} kata dengan benar untuk menang.</small>`;
      this.toast.show(msg, 2600);
    });
    bus.on('session:state', (st) => {
      this.hud.set({
        lives: st.lives,
        maxLives: st.maxLives,
        timeLeft: st.timeLeft,
        score: st.score,
        streak: st.streak,
        goal: st.mode === 'boss' || st.goal === null ? null : `${Math.min(st.correct, st.goal)}/${st.goal}`,
      });
      if (st.mode === 'boss' && st.bossHp !== null && st.bossMaxHp !== null) {
        this.bossHud.update(st.bossHp, st.bossMaxHp, st.questionTimeLeft, st.questionTimeLimit);
      }
    });
    bus.on('session:end', ({ summary, record }) => {
      this.reveal.hide();
      this.result.show(summary, record);
    });
    bus.on('hunter:busy', ({ busy }) => this.answer.setEnabled(!busy));

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.result.visible && !this.learn.visible && !this.bossIntro.visible && !this.review.visible) {
        this.setPaused(!this.pause.visible);
      }
    });
    // Pindah aplikasi / kunci layar → otomatis pause.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !this.result.visible && !this.learn.visible && !this.bossIntro.visible) this.setPaused(true);
    });
  }

  setPaused(paused: boolean): void {
    if (paused === this.pause.visible) return;
    if (paused && this.result.visible) return;
    if (paused) {
      pronunciation.stop();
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
