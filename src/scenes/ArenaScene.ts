import Phaser from 'phaser';
import { SCENES } from '../config/GameConfig';
import { bus } from '../core/EventBus';
import type { ArenaLayout } from '../core/Layout';
import { getViewport } from '../core/services';
import { artScale } from '../art/TextureFactory';
import { ArenaBackground } from '../entities/ArenaBackground';
import { Hunter } from '../entities/Hunter';
import { HunterAnimator } from '../entities/HunterAnimator';
import { Projectile, type ProjectileResult } from '../entities/Projectile';
import { Target } from '../entities/Target';

/**
 * ArenaScene: arena hutan tempat pemburu menembak target.
 *
 * Phase 4: menekan SHOOT menjalankan urutan tembakan lengkap:
 *   bidik → isi energi → kilatan → PROYEKTIL terbang → TABRAKAN →
 *   retak → HANCUR jadi bintang & serpihan → skor → target baru.
 * Pemeriksaan benar/salah ditambahkan di Phase 5.
 */
export class ArenaScene extends Phaser.Scene {
  background!: ArenaBackground;
  hunter!: Hunter;
  anim!: HunterAnimator;
  target!: Target;
  private busy = false;
  private unsubscribe: Array<() => void> = [];

  constructor() {
    super(SCENES.arena);
  }

  create(): void {
    const vp = getViewport();
    this.busy = false;
    this.background = new ArenaBackground(this);
    this.hunter = new Hunter(this, 0, 0).setDepth(10);
    this.target = new Target(this, 0, 0, vp.dpr * 1.5).setDepth(9);
    this.target.setWord('Apel', 'item-apple');
    this.applyLayout(vp.layout);
    this.anim = new HunterAnimator(this, this.hunter);

    this.unsubscribe.push(
      bus.on('layout:changed', (L) => this.applyLayout(L)),
      bus.on('game:pause', () => this.scene.pause()),
      bus.on('game:resume', () => this.scene.resume()),
      bus.on('answer:submit', () => void this.shoot()),
      bus.on('debug:anim', ({ name }) => void this.runAnimation(name)),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribe.forEach((u) => u());
      this.unsubscribe = [];
      this.anim.destroy();
      this.background.destroy();
    });

    bus.emit('target:shown', { indonesian: 'Apel' });
    bus.emit('game:ready', { width: vp.cssWidth, height: vp.cssHeight });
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

  /**
   * Urutan tembakan lengkap. Mengembalikan true bila target hancur.
   * Panel jawaban dikunci selama urutan berjalan agar tidak bisa
   * menembak dua kali sekaligus.
   */
  async shoot(): Promise<boolean> {
    if (this.busy) return false;
    this.setBusy(true);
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
      bus.emit('shot:hit', { x: result.point.x, y: result.point.y, points: 10, boardTop: top.y });
      void this.anim.happy(300);
      await this.target.explode();
      await this.wait(260);
      await this.target.spawn('Apel', 'item-apple');
      await firing;
      return true;
    } finally {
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
