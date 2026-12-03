import Phaser from 'phaser';
import { SCENES } from '../config/GameConfig';
import { bus } from '../core/EventBus';
import type { ArenaLayout } from '../core/Layout';
import { getViewport } from '../core/services';
import { artScale } from '../art/TextureFactory';
import { ensureItemTexture, itemTextureKey } from '../art/itemArt';
import { VOCABULARY, type VocabEntry } from '../data/vocabulary';
import { ArenaBackground } from '../entities/ArenaBackground';
import { Hunter } from '../entities/Hunter';
import { HunterAnimator } from '../entities/HunterAnimator';
import { Projectile, type ProjectileResult } from '../entities/Projectile';
import { Target } from '../entities/Target';
import { configFor, GameSession, type GameMode } from '../systems/GameSession';
import { getLevel } from '../systems/Levels';
import { progress } from '../systems/ProgressStore';

export interface ArenaStartData {
  mode?: GameMode;
  levelId?: number;
}

/**
 * ArenaScene: arena hutan tempat pemburu menembak target.
 *
 * Phase 5–6: jawaban diperiksa oleh GameSession.
 *   BENAR → bidik, tembak, target hancur, skor + bonus beruntun, kata baru.
 *   SALAH → tidak menembak, target tetap, "WRONG ANSWER", nyawa berkurang
 *           (kecuali Practice; di Practice jawaban benar ditampilkan).
 * Timer berjalan di update() dan berhenti saat pause / animasi tembakan.
 */
export class ArenaScene extends Phaser.Scene {
  background!: ArenaBackground;
  hunter!: Hunter;
  anim!: HunterAnimator;
  target!: Target;
  session!: GameSession;
  private busy = false;
  /** >0 = timer dihentikan sementara (animasi tembakan / target muncul). */
  private frozen = 0;
  private finished = false;
  private lastShownSecond = -1;
  private unsubscribe: Array<() => void> = [];

  constructor() {
    super(SCENES.arena);
  }

  create(data: ArenaStartData = {}): void {
    const vp = getViewport();
    this.busy = false;
    this.frozen = 0;
    this.finished = false;
    this.lastShownSecond = -1;
    const mode = data.mode ?? 'time';
    const levelId = data.levelId ?? 1;
    this.session = new GameSession(configFor(mode, levelId), VOCABULARY);

    this.background = new ArenaBackground(this);
    this.hunter = new Hunter(this, 0, 0).setDepth(10);
    this.target = new Target(this, 0, 0, vp.dpr * 1.5).setDepth(9);
    this.target.setWord('', 'item-apple');
    this.target.setVisible(false);
    this.applyLayout(vp.layout);
    this.anim = new HunterAnimator(this, this.hunter);

    this.unsubscribe.push(
      bus.on('layout:changed', (L) => this.applyLayout(L)),
      bus.on('game:pause', () => this.scene.pause()),
      bus.on('game:resume', () => this.scene.resume()),
      bus.on('answer:submit', ({ text }) => void this.handleAnswer(text)),
      bus.on('practice:skip', () => void this.skip()),
      bus.on('debug:anim', ({ name }) => void this.runAnimation(name)),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribe.forEach((u) => u());
      this.unsubscribe = [];
      this.anim.destroy();
      this.background.destroy();
    });

    const level = mode === 'level' ? getLevel(levelId) : null;
    bus.emit('session:start', { mode, levelId: level?.id ?? null, levelName: level?.name ?? null, goal: level?.goal ?? null });
    this.emitState();
    bus.emit('game:ready', { width: vp.cssWidth, height: vp.cssHeight });

    // Kata pertama: tunggu gambarnya siap, lalu target naik dari tanah.
    this.setBusy(true);
    void this.showWord(this.session.current).finally(() => this.setBusy(false));
  }

  update(_time: number, delta: number): void {
    if (this.finished || this.frozen > 0) return;
    const ended = this.session.tick((delta / 1000) * this.time.timeScale);
    const left = this.session.state().timeLeft;
    if (left !== null && Math.ceil(left) !== this.lastShownSecond) {
      this.lastShownSecond = Math.ceil(left);
      this.emitState();
    }
    if (ended) void this.finish();
  }

  private emitState(): void {
    bus.emit('session:state', this.session.state());
  }

  private applyLayout(L: ArenaLayout): void {
    const vp = getViewport();
    this.cameras.main.setSize(vp.deviceWidth, vp.deviceHeight);
    this.cameras.main.setZoom(vp.dpr).centerOn(L.width / 2, L.height / 2);
    this.background.applyLayout(L);
    this.hunter.applyLayout(L.hunter.x, L.hunter.y, L.unit);
    this.target.applyLayout(L.target.x, L.target.y, L.unit);
  }

  private setBusy(busy: boolean): void {
    this.busy = busy;
    bus.emit('hunter:busy', { busy });
  }

  /** Siapkan gambar kata lalu munculkan target. */
  private async showWord(word: VocabEntry): Promise<void> {
    this.frozen++;
    try {
      const key = await this.loadItem(word);
      if (!this.sys.isActive() && !this.sys.isPaused()) return;
      await this.target.spawn(word.indonesian, key);
      bus.emit('target:shown', { indonesian: word.indonesian });
    } finally {
      this.frozen--;
    }
  }

  private loadItem(word: VocabEntry): Promise<string> {
    const keep = this.target ? [itemTextureKey(this.session.current.icon)] : [];
    return ensureItemTexture(this.textures, word.icon, getViewport().dpr, keep);
  }

  /** Pemain mengirim jawaban. */
  private async handleAnswer(text: string): Promise<void> {
    if (this.busy || this.finished || this.session.isOver) return;
    const outcome = this.session.submit(text);
    progress.recordAnswer(outcome.entry.id, outcome.correct);
    this.emitState();

    if (!outcome.correct) {
      await this.wrongAnswer(outcome.lostLife, outcome.entry);
      if (outcome.ended) await this.finish();
      return;
    }

    // Siapkan kata berikutnya sambil animasi tembakan berjalan.
    const nextWord = outcome.ended ? null : this.session.next();
    const nextKey = nextWord ? this.loadItem(nextWord) : null;
    await this.shoot(outcome.points, outcome.bonus, outcome.streak, async () => {
      if (!nextWord || !nextKey) return;
      await this.target.spawn(nextWord.indonesian, await nextKey);
      bus.emit('target:shown', { indonesian: nextWord.indonesian });
    });
    if (outcome.ended) await this.finish();
  }

  private async wrongAnswer(lostLife: boolean, entry: VocabEntry): Promise<void> {
    this.setBusy(true);
    try {
      const top = this.target.getWorldTransformMatrix().transformPoint(0, -425);
      const aim = this.target.getAimPoint();
      bus.emit('answer:wrong', {
        x: aim.x,
        y: top.y,
        lostLife,
        correctAnswer: this.session.config.mode === 'practice' ? entry.english : null,
      });
      this.target.wobble();
      if (lostLife) this.cameras.main.shake(140, 0.005);
      await this.anim.sad(260);
      void this.anim.idle();
    } finally {
      this.setBusy(false);
    }
  }

  /** Practice: lewati kata yang sulit. */
  private async skip(): Promise<void> {
    if (this.busy || this.finished) return;
    const word = this.session.skip();
    if (!word) return;
    this.setBusy(true);
    try {
      await new Promise<void>((r) =>
        this.tweens.add({ targets: this.target, scaleY: 0.05, duration: 160, ease: 'Back.easeIn', onComplete: () => r() }),
      );
      this.target.setVisible(false);
      await this.showWord(word);
    } finally {
      this.setBusy(false);
    }
  }

  /** Permainan selesai: animasi menang/kalah lalu kirim hasil ke UI. */
  private async finish(): Promise<void> {
    if (this.finished) return;
    this.finished = true;
    this.setBusy(true);
    const summary = this.session.summary();
    const record = progress.recordGame(summary);
    this.emitState();
    const good = summary.won || (summary.mode !== 'level' && summary.stars >= 2);
    if (good) void this.anim.victory();
    else void this.anim.defeat();
    await this.wait(900);
    bus.emit('session:end', { summary, record });
  }

  /**
   * Urutan tembakan lengkap. `respawn` dipanggil setelah target hancur
   * (memunculkan kata berikutnya).
   */
  async shoot(points = 10, bonus = 0, streak = 1, respawn?: () => Promise<void>): Promise<boolean> {
    if (this.busy) return false;
    this.setBusy(true);
    this.frozen++;
    try {
      this.target.lockOn();
      await this.anim.aimAt(this.target.getAimPoint());

      // Proyektil dibuat TEPAT saat kilatan moncong muncul (di dalam fire()).
      let firing: Promise<void> = Promise.resolve();
      const result = await new Promise<ProjectileResult>((resolve) => {
        firing = this.anim.fire((shot) => {
          const projectile = new Projectile(this, shot, shot.angle, this.target, this.hunter.worldScale);
          void projectile.result.then(resolve);
        });
      });
      if (!result.hit) {
        await firing;
        bus.emit('shot:miss', undefined);
        await this.anim.idle();
        return false;
      }

      this.impact(result.point);
      await this.target.hit(result.point, result.angle);
      const top = this.target.getWorldTransformMatrix().transformPoint(0, -425);
      bus.emit('shot:hit', { x: result.point.x, y: result.point.y, points, bonus, streak, boardTop: top.y });
      void this.anim.happy(300);
      await this.target.explode();
      await this.wait(260);
      if (respawn) await respawn();
      else await this.target.spawn(this.session.current.indonesian, itemTextureKey(this.session.current.icon));
      await firing;
      return true;
    } finally {
      this.frozen--;
      this.setBusy(false);
    }
  }

  /** Kilatan, gelombang kejut & percikan di titik tabrakan. */
  private impact(p: { x: number; y: number }): void {
    const s = this.hunter.worldScale;
    const flash = this.add.image(p.x, p.y, 'fx-glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(16);
    const gs = artScale('fx-glow');
    flash.setScale(0.3 * s * gs);
    this.tweens.add({ targets: flash, scale: 2 * s * gs, alpha: 0, duration: 260, ease: 'Cubic.easeOut', onComplete: () => flash.destroy() });

    const rs = artScale('fx-ring');
    const ring = this.add.image(p.x, p.y, 'fx-ring').setDepth(16).setScale(0.2 * s * rs);
    this.tweens.add({ targets: ring, scale: 2.4 * s * rs, alpha: 0, duration: 340, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });

    const sparks = this.add
      .particles(p.x, p.y, 'fx-spark', {
        speed: { min: 200 * s, max: 600 * s },
        angle: { min: 0, max: 360 },
        lifespan: { min: 200, max: 400 },
        scale: { start: 1.2 * s * artScale('fx-spark'), end: 0 },
        blendMode: Phaser.BlendModes.ADD,
        emitting: false,
      })
      .setDepth(17);
    sparks.explode(16);
    this.time.delayedCall(500, () => sparks.destroy());
    this.cameras.main.shake(100, 0.004);
  }

  private wait(ms: number): Promise<void> {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }

  /** Dipakai alat uji animasi. */
  private async runAnimation(name: string): Promise<void> {
    if (this.busy && name !== 'idle') return;
    switch (name) {
      case 'idle':
        await this.anim.idle();
        break;
      case 'aim':
        this.target.lockOn();
        await this.anim.aimAt(this.target.getAimPoint());
        break;
      case 'shoot':
        await this.shoot();
        break;
      case 'happy':
        await this.anim.happy();
        break;
      case 'sad':
        await this.anim.sad();
        break;
      case 'victory':
        await this.anim.victory();
        break;
      case 'defeat':
        await this.anim.defeat();
        break;
    }
  }
}
