import { bus } from '../core/EventBus';
import type { ArenaLayout } from '../core/Layout';
import { getBoss } from '../data/bosses';
import { CATEGORY_LABELS } from '../data/vocabulary';
import { getLevel } from '../systems/Levels';
import { progress } from '../systems/ProgressStore';
import { RotatePrompt, requestLandscape } from './RotatePrompt';
import { AnimTester } from './AnimTester';
import { BossHud } from './BossHud';
import { BossIntro } from './BossIntro';
import { ChoicePanel } from './ChoicePanel';
import { WordReveal } from './WordReveal';
import { audio } from '../systems/AudioManager';
import { pronunciation } from '../systems/PronunciationManager';
import { HitPopup } from './HitPopup';
import { LearnScreen } from './LearnScreen';
import { LevelSelectScreen } from './LevelSelectScreen';
import { Hud } from './Hud';
import { MainMenu } from './MainMenu';
import { PauseOverlay } from './PauseOverlay';
import { ResultPanel } from './ResultPanel';
import { SettingsScreen } from './SettingsScreen';
import { Toast } from './Toast';
import { PromptReader } from './PromptReader';
import { VoiceController } from './VoiceController';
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
  readonly menu: MainMenu;
  readonly levels: LevelSelectScreen;
  readonly settingsScreen: SettingsScreen;
  readonly rotate: RotatePrompt;
  readonly voiceMode: VoiceController;
  /** Ada permainan yang sedang berlangsung di arena (bukan latar menu). */
  private playing = false;
  /** Permainan dijeda otomatis oleh RotatePrompt. */
  private pausedByRotate = false;

  constructor(rootId = 'ui-root') {
    const el = document.getElementById(rootId);
    if (!el) throw new Error(`Elemen #${rootId} tidak ditemukan di index.html`);
    this.root = el;
    this.root.innerHTML = '';
    this.rotate = new RotatePrompt(
      () => this.playing && !this.anyScreenOpen,
      (shown) => {
        // HP diputar tegak di tengah permainan → jeda; diputar balik → lanjut.
        if (shown && !this.pause.visible) {
          this.pausedByRotate = true;
          pronunciation.stop();
          bus.emit('game:pause', undefined);
        } else if (!shown && this.pausedByRotate) {
          this.pausedByRotate = false;
          if (!this.pause.visible) bus.emit('game:resume', undefined);
        }
      },
    );

    this.hud = new Hud(() => this.setPaused(true));
    this.bossHud = new BossHud();
    this.answer = new ChoicePanel();
    this.reveal = new WordReveal();
    this.toast = new Toast();
    new PromptReader(() => this.playing && !this.anyScreenOpen);
    this.voiceMode = new VoiceController(this.answer, undefined, (html) => this.toast.show(html, 3600));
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
    this.menu = new MainMenu();
    // Peta Level menggantikan Menu Utama → tombol ✕ kembali ke Menu Utama.
    this.levels = new LevelSelectScreen(() => bus.emit('menu:open', undefined));
    this.settingsScreen = new SettingsScreen(() => this.settingsScreen.hide());
    // Panel uji animasi hanya untuk pengembangan: buka dengan ?dev=1.
    // Menu Utama & Peta Level sudah menggantikannya untuk pemain.
    if (new URLSearchParams(location.search).has('dev')) this.root.append(new AnimTester().el);
    this.root.append(
      this.hud.el,
      this.bossHud.el,
      this.toast.el,
      this.reveal.el,
      this.answer.el,
      this.pause.el,
      this.result.el,
      this.learn.el,
      this.bossIntro.el,
      this.review.el,
      this.levels.el,
      this.settingsScreen.el,
      this.menu.el,
      this.rotate.el,
    );

    let currentBoss: ReturnType<typeof getBoss> | null = null;

    bus.on('layout:changed', (L) => this.applyLayout(L));
    const popup = new HitPopup(this.root);
    bus.on('question:shown', ({ choices }) => this.answer.setChoices(choices));
    bus.on('answer:result', ({ chosenId, correctId, correct, retry }) => {
      if (correct) audio.play('shoot');
      this.answer.showResult(chosenId, correctId, correct, retry);
    });
    // Bunyi klik untuk semua tombol UI.
    this.root.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('button')) audio.play('click');
    });
    bus.on('word:reveal', ({ english, indonesian, x, y }) => {
      const say = () => void pronunciation.speak(english);
      this.reveal.show(english, indonesian, x, y, say);
      this.answer.setReplay(english, say);
    });
    bus.on('word:revealEnd', () => this.reveal.hide());
    bus.on('shot:hit', ({ x, boardTop, points, streak, crit }) => {
      popup.show(x + 40, boardTop + 10, points, streak, crit);
      audio.play(crit ? 'crit' : 'hit');
      if (currentBoss) this.bossHud.flashHit(!!crit);
    });
    bus.on('answer:wrong', ({ x, y, lostLife, correctAnswer }) => {
      popup.showWrong(x, y + 10, lostLife, correctAnswer);
      // Tombol speaker kini memutar jawaban yang BENAR agar pemain belajar.
      if (correctAnswer) this.answer.setReplay(correctAnswer, () => void pronunciation.speak(correctAnswer));
      audio.play('wrong');
      this.answer.shake();
    });
    bus.on('boss:attack', () => {
      this.bossHud.flashAttack();
      audio.play('bossAttack');
    });
    bus.on('review:open', () => this.review.show());
    bus.on('menu:open', () => {
      this.playing = false;
      this.result.hide();
      this.learn.hide();
      this.bossIntro.hide();
      this.levels.hide();
      this.settingsScreen.hide();
      this.review.hide();
      this.menu.show();
    });
    bus.on('levels:open', () => {
      this.menu.hide();
      this.levels.show();
    });
    bus.on('settings:open', () => this.settingsScreen.show());

    // HP: masuk layar penuh mendatar saat pemain mulai bermain (sentuhan).
    const wantLandscape = () => void requestLandscape();
    bus.on('level:preview', wantLandscape);
    bus.on('boss:preview', wantLandscape);
    bus.on('game:start', () => {
      wantLandscape();
      this.result.hide();
      this.pause.hide();
      this.learn.hide();
      this.bossIntro.hide();
      this.menu.hide();
      this.levels.hide();
    });
    bus.on('level:preview', ({ levelId }) => {
      this.result.hide();
      this.pause.hide();
      this.levels.hide();
      this.menu.hide();
      this.learn.show(levelId, () => bus.emit('game:start', { mode: 'level', levelId }));
    });
    bus.on('boss:preview', ({ levelId }) => {
      this.result.hide();
      this.pause.hide();
      this.levels.hide();
      this.menu.hide();
      this.bossIntro.show(levelId, (practice) => bus.emit('game:start', { mode: 'boss', levelId, practice }));
    });
    bus.on('session:start', ({ mode, levelId, goal }) => {
      this.result.hide();
      this.reveal.hide();
      this.answer.setChoices([]);
      this.answer.setReplay(null, null);
      this.answer.setSkipVisible(mode === 'practice');
      currentBoss = mode === 'boss' && levelId !== null ? getBoss(levelId) : null;
      // Arena latar di belakang Menu Utama juga memulai sesi; itu bukan
      // permainan sungguhan selama menu terbuka (lihat anyScreenOpen).
      this.playing = true;
      queueMicrotask(() => this.rotate.refresh());
      if (currentBoss) this.bossHud.show(currentBoss.levelId);
      else this.bossHud.hide();
      // Di Boss Battle pesan pembuka tampil sebagai "ucapan" Boss di kanan.
      this.toast.el.dataset.place = currentBoss ? 'boss' : 'side';
      const theme =
        (mode === 'level' || mode === 'boss') && levelId !== null
          ? CATEGORY_LABELS[getLevel(levelId).category].en.toUpperCase().replace(' AND ', ' & ')
          : null;
      this.hud.set({
        levelLabel: mode === 'level' || mode === 'boss' ? 'LEVEL' : 'MODE',
        levelValue: mode === 'level' || mode === 'boss' ? String(levelId) : mode === 'time' ? 'TIME' : 'PRACTICE',
        theme,
        coins: progress.get().coins,
        goal: goal === null ? null : `0/${goal}`,
      });
      const msg =
        mode === 'practice'
          ? '<b>Practice</b><br><small>Tanpa waktu & tanpa kehilangan nyawa. Boleh lewati kata.</small>'
          : mode === 'time'
            ? '<b>Time Challenge</b><br><small>Jawab sebanyak mungkin dalam 60 detik!</small>'
            : mode === 'boss'
              ? `<b>${currentBoss?.name}</b><br><small>"${currentBoss?.quote}"</small>`
              : `<b>Level ${levelId}</b><br><small>Tembak ${goal} kata dengan benar untuk menang.</small>`;
      this.toast.show(msg, 1500);
      
    });
    bus.on('session:state', (st) => {
      const boss = st.mode === 'boss';
      // Boss Battle: timer HUD = sisa waktu soal ini; progres = nomor soal.
      const timeLeft = boss && st.questionTimeLimit ? st.questionTimeLeft : st.timeLeft;
      const goal = boss
        ? st.questionTotal
          ? `${Math.min(st.questionNo, st.questionTotal)}/${st.questionTotal}`
          : null
        : st.goal === null
          ? null
          : `${Math.min(st.correct, st.goal)}/${st.goal}`;
      this.hud.set({
        lives: st.lives,
        maxLives: st.maxLives,
        timeLeft,
        score: st.score,
        streak: st.streak,
        goal,
        questionTimer: boss && !!st.questionTimeLimit,
      });
      if (boss && st.bossHp !== null && st.bossMaxHp !== null) {
        this.bossHud.update(st.bossHp, st.bossMaxHp, st.questionTimeLeft, st.questionTimeLimit);
        this.bossHud.setProgress(st.questionNo, st.questionTotal);
      }
    });
    bus.on('session:end', ({ summary, record }) => {
      this.reveal.hide();
      this.hud.set({ coins: progress.get().coins });
      audio.play(summary.won || summary.stars >= 2 ? 'win' : 'lose');
      if (record.newBadges.length || record.unlockedLevel) {
        window.setTimeout(() => audio.play('reward'), 700);
      }
      this.result.show(summary, record);
      this.playing = false;
      this.rotate.refresh();
    });
    bus.on('hunter:busy', ({ busy }) => this.answer.setEnabled(!busy));

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.anyScreenOpen) this.setPaused(!this.pause.visible);
    });
    // Pindah aplikasi / kunci layar → otomatis pause.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !this.anyScreenOpen) this.setPaused(true);
    });
  }

  /** Ada layar penuh (menu / hasil / belajar) yang sedang terbuka? */
  private get anyScreenOpen(): boolean {
    return (
      this.result.visible ||
      this.learn.visible ||
      this.bossIntro.visible ||
      this.review.visible ||
      this.menu.visible ||
      this.levels.visible ||
      this.settingsScreen.visible
    );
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
    s.setProperty('--panel-w', `${L.panel.width}px`);
    s.setProperty('--panel-h', `${L.panel.height}px`);
    s.setProperty('--panel-bottom', `${L.panel.bottom}px`);
    s.setProperty('--btn-h', `${L.panel.buttonHeight}px`);
    s.setProperty('--tab-h', `${L.panel.tabHeight}px`);
    s.setProperty('--choice-cols', String(L.panel.cols));
    // Bar HP Boss melayang tepat di atas Boss (sisi kanan).
    const barW = Math.min(L.boss.maxWidth, L.compact ? 300 : 460);
    s.setProperty('--boss-bar-w', `${barW}px`);
    s.setProperty('--boss-bar-left', `${Math.max(8, Math.min(L.width - barW - 8, L.boss.x - barW / 2))}px`);
    this.root.dataset.orientation = L.orientation;
    this.root.dataset.cols = String(L.panel.cols);
    this.rotate.refresh();
    this.root.dataset.panel = L.panelMode;
    this.root.classList.toggle('compact', L.compact);
  }
}
