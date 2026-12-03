import Phaser from 'phaser';
import { computeAimAngle } from '../core/aimMath';
import type { Hunter } from './Hunter';

export type HunterState = 'idle' | 'aiming' | 'firing' | 'happy' | 'sad' | 'victory' | 'defeat';

export interface ShotInfo {
  /** Titik moncong di dunia saat menembak. */
  x: number;
  y: number;
  /** Arah laras (derajat). */
  angle: number;
}

type Channel = 'breath' | 'scarf' | 'sway' | 'aim' | 'head' | 'rig' | 'fx';

/**
 * HunterAnimator: semua animasi karakter & senjata.
 *
 * Setiap aksi mengembalikan Promise, jadi urutan bisa ditulis rapi:
 *   await anim.aimAt(target);
 *   await anim.fire((shot) => spawnProjectile(shot));   // Phase 4
 *   await anim.happy();
 *
 * Animasi dibagi per "channel" (napas, syal, bidik, kepala, badan, efek)
 * agar tidak saling bertabrakan: aksi baru hanya menghentikan channel yang
 * ia pakai, sehingga napas & syal tetap hidup saat membidik.
 */
export class HunterAnimator {
  state: HunterState = 'idle';
  private scene: Phaser.Scene;
  private h: Hunter;
  private channels = new Map<Channel, Phaser.Tweens.Tween[]>();
  private blinkTimer?: Phaser.Time.TimerEvent;
  private victoryTimer?: Phaser.Time.TimerEvent;
  private aimAngle = 0;

  constructor(scene: Phaser.Scene, hunter: Hunter) {
    this.scene = scene;
    this.h = hunter;
    this.startBreathing();
    this.startScarf();
    this.startSway();
    this.scheduleBlink();
  }

  // ───────────────────────── helper ─────────────────────────

  private tween(channel: Channel, config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => {
      const tw = this.scene.tweens.add({
        ...config,
        onComplete: () => resolve(),
        onStop: () => resolve(),
      });
      const list = this.channels.get(channel) ?? [];
      list.push(tw);
      this.channels.set(channel, list.filter((t) => t.isPlaying() || t === tw));
    });
  }

  private stop(...channels: Channel[]): void {
    for (const c of channels) {
      for (const tw of this.channels.get(c) ?? []) tw.stop();
      this.channels.set(c, []);
    }
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.scene.time.delayedCall(ms, resolve));
  }

  // ───────────────────────── animasi latar (selalu jalan) ─────────────────────────

  private startBreathing(): void {
    const h = this.h;
    const cfg = { duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' };
    void this.tween('breath', { targets: h.torso, scaleY: 1.025, ...cfg });
    void this.tween('breath', { targets: h.headRoot, y: h.rest.headRootY - 5, ...cfg });
    void this.tween('breath', { targets: h.aimRoot, y: h.rest.aimRootY - 4, ...cfg });
  }

  private startScarf(): void {
    this.h.scarfPivot.setAngle(-3);
    void this.tween('scarf', {
      targets: this.h.scarfPivot,
      angle: 4,
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /** Senjata bergoyang pelan saat diam (berhenti saat membidik). */
  private startSway(): void {
    this.stop('sway');
    void this.tween('sway', {
      targets: this.h.aimRoot,
      angle: { from: -1.5, to: 1.5 },
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private stopSway(duration = 120): Promise<void> {
    this.stop('sway');
    return this.tween('sway', { targets: this.h.aimRoot, angle: 0, duration, ease: 'Sine.easeOut' });
  }

  private scheduleBlink(): void {
    this.blinkTimer = this.scene.time.delayedCall(Phaser.Math.Between(1800, 4200), () => {
      this.h.blink();
      if (Math.random() < 0.2) this.scene.time.delayedCall(220, () => this.h.blink());
      this.scheduleBlink();
    });
  }

  // ───────────────────────── aksi ─────────────────────────

  /** Kembali ke pose diam (siap). */
  async idle(duration = 260): Promise<void> {
    this.state = 'idle';
    this.victoryTimer?.remove();
    this.stop('aim', 'head', 'rig');
    this.h.setExpression('normal');
    this.aimAngle = 0;
    const ease = 'Cubic.easeOut';
    await Promise.all([
      this.tween('aim', { targets: this.h.aimGroup, angle: 0, x: 0, y: 0, duration, ease }),
      this.tween('head', { targets: this.h.headGroup, angle: 0, y: 0, duration, ease }),
      this.tween('rig', { targets: this.h.rig, y: 0, x: 0, angle: 0, scaleX: 1, scaleY: 1, duration, ease }),
    ]);
    if (this.state === 'idle') this.startSway();
  }

  /** Membidik titik dunia (senjata berputar di bahu, kepala ikut melirik). */
  async aimAt(target: { x: number; y: number }, duration = 220): Promise<number> {
    this.state = 'aiming';
    this.victoryTimer?.remove();
    this.stop('aim', 'head', 'rig');
    this.h.setExpression('normal');
    await this.stopSway(Math.min(120, duration));
    const pivot = this.h.getPivotWorldPoint();
    const angle = computeAimAngle(pivot, target, this.h.muzzleLocal.y * this.h.worldScale);
    this.aimAngle = angle;
    const ease = 'Cubic.easeOut';
    await Promise.all([
      this.tween('aim', { targets: this.h.aimGroup, angle, x: 0, y: 0, duration, ease }),
      this.tween('head', { targets: this.h.headGroup, angle: angle * 0.25, y: 0, duration, ease }),
      this.tween('rig', { targets: this.h.rig, y: 0, x: 0, angle: 0, scaleX: 1, scaleY: 1, duration, ease }),
    ]);
    return angle;
  }

  /**
   * Menembak: isi energi → kilatan moncong → recoil.
   * onShot dipanggil TEPAT saat kilatan muncul, dengan posisi moncong &
   * arah laras — dipakai Phase 4 untuk memunculkan proyektil.
   */
  async fire(onShot?: (shot: ShotInfo) => void): Promise<void> {
    this.state = 'firing';
    const h = this.h;
    const fx = h.fxScale;

    // 1) Isi energi: cahaya membesar di moncong.
    h.muzzleGlow.setVisible(true).setAlpha(0.2).setScale(0.1 * fx.glow);
    await this.tween('fx', { targets: h.muzzleGlow, alpha: 1, scale: 0.55 * fx.glow, duration: 130, ease: 'Quad.easeIn' });

    // 2) Tembak: hitung posisi moncong SEBELUM recoil menggeser senjata.
    const muzzle = h.getMuzzleWorldPoint();
    const shot: ShotInfo = { x: muzzle.x, y: muzzle.y, angle: h.getBarrelAngle() };
    h.setExpression('shout');
    h.muzzleFlash.setVisible(true).setAlpha(1).setScale(0.45 * fx.flash);
    void this.tween('fx', { targets: h.muzzleFlash, scale: 1.05 * fx.flash, alpha: 0, duration: 170, ease: 'Quad.easeOut' }).then(() =>
      h.muzzleFlash.setVisible(false),
    );
    void this.tween('fx', { targets: h.muzzleGlow, scale: 1.2 * fx.glow, alpha: 0, duration: 220, ease: 'Quad.easeOut' }).then(() =>
      h.muzzleGlow.setVisible(false),
    );
    this.sparks(shot);
    this.scene.cameras.main.shake(90, 0.0025);
    onShot?.(shot);

    // 3) Recoil: senjata tersentak ke belakang & ke atas, badan sedikit terdorong.
    const back = 18;
    const r = Phaser.Math.DegToRad(this.aimAngle);
    this.stop('aim', 'rig');
    void this.tween('rig', { targets: h.rig, x: -5, duration: 60, yoyo: true, ease: 'Quad.easeOut' });
    await this.tween('aim', {
      targets: h.aimGroup,
      x: -Math.cos(r) * back,
      y: -Math.sin(r) * back,
      angle: this.aimAngle - 9,
      duration: 60,
      ease: 'Quad.easeOut',
    });
    await this.tween('aim', { targets: h.aimGroup, x: 0, y: 0, angle: this.aimAngle, duration: 280, ease: 'Back.easeOut' });
    if (h.getExpression() === 'shout') h.setExpression('normal');
    this.state = 'aiming';
  }

  private sparks(shot: ShotInfo): void {
    const s = this.h.worldScale;
    const em = this.scene.add
      .particles(shot.x, shot.y, 'fx-spark', {
        speed: { min: 180 * s, max: 520 * s },
        angle: { min: shot.angle - 28, max: shot.angle + 28 },
        lifespan: { min: 180, max: 340 },
        scale: { start: 0.55 * s * this.h.fxScale.glow * 2, end: 0 },
        rotate: { min: 0, max: 180 },
        blendMode: Phaser.BlendModes.ADD,
        emitting: false,
      })
      .setDepth(this.h.depth + 1);
    em.explode(10);
    this.scene.time.delayedCall(450, () => em.destroy());
  }

  /** Senang: lompat kecil, mata tersenyum, senjata sedikit diangkat. */
  async happy(hold = 450): Promise<void> {
    this.state = 'happy';
    this.stop('aim', 'head', 'rig');
    this.h.setExpression('happy');
    const ease = 'Quad.easeOut';
    void this.tween('aim', { targets: this.h.aimGroup, angle: -14, x: 0, y: 0, duration: 200, ease });
    void this.tween('head', { targets: this.h.headGroup, angle: -5, y: 0, duration: 200, ease });
    await this.tween('rig', { targets: this.h.rig, y: -34, scaleY: 1.04, duration: 170, ease, yoyo: true });
    await this.tween('rig', { targets: this.h.rig, scaleY: 0.95, scaleX: 1.03, duration: 70, yoyo: true, ease: 'Quad.easeOut' });
    await this.wait(hold);
    if (this.state === 'happy') await this.idle();
  }

  /** Kecewa: senjata turun, kepala menunduk & menggeleng, badan lesu. */
  async sad(hold = 650): Promise<void> {
    this.state = 'sad';
    this.stop('aim', 'head', 'rig');
    this.h.setExpression('sad');
    void this.stopSway();
    const ease = 'Cubic.easeOut';
    void this.tween('aim', { targets: this.h.aimGroup, angle: 22, x: -6, y: 6, duration: 260, ease });
    void this.tween('rig', { targets: this.h.rig, scaleY: 0.96, duration: 260, ease });
    await this.tween('head', { targets: this.h.headGroup, angle: 8, y: 6, duration: 220, ease });
    await this.tween('head', { targets: this.h.headGroup, angle: 1, duration: 140, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
    await this.wait(hold);
    if (this.state === 'sad') await this.idle();
  }

  /** Menang: senjata diangkat ke atas, melompat-lompat gembira (terus). */
  async victory(): Promise<void> {
    this.state = 'victory';
    this.stop('aim', 'head', 'rig');
    void this.stopSway();
    this.h.setExpression('happy');
    // Senjata diangkat ke kanan atas (tidak menutupi wajah).
    void this.tween('aim', { targets: this.h.aimGroup, angle: -40, x: 40, y: -8, duration: 260, ease: 'Back.easeOut' });
    void this.tween('head', { targets: this.h.headGroup, angle: -8, y: 0, duration: 260, ease: 'Cubic.easeOut' });
    const hop = async () => {
      if (this.state !== 'victory') return;
      await this.tween('rig', { targets: this.h.rig, y: -48, scaleY: 1.05, duration: 220, yoyo: true, ease: 'Quad.easeOut' });
      if (this.state !== 'victory') return;
      await this.tween('rig', { targets: this.h.rig, scaleY: 0.93, scaleX: 1.04, duration: 80, yoyo: true, ease: 'Quad.easeOut' });
    };
    await hop();
    await hop();
    this.victoryTimer = this.scene.time.addEvent({ delay: 1100, loop: true, callback: () => void hop() });
  }

  /** Kalah: badan lemas, senjata terkulai, kepala tertunduk (tetap). */
  async defeat(): Promise<void> {
    this.state = 'defeat';
    this.victoryTimer?.remove();
    this.stop('aim', 'head', 'rig');
    void this.stopSway();
    this.h.setExpression('sad');
    const ease = 'Cubic.easeInOut';
    await Promise.all([
      this.tween('aim', { targets: this.h.aimGroup, angle: 35, x: -12, y: 14, duration: 500, ease }),
      this.tween('head', { targets: this.h.headGroup, angle: 14, y: 12, duration: 500, ease }),
      this.tween('rig', { targets: this.h.rig, scaleY: 0.92, scaleX: 1.03, duration: 500, ease }),
    ]);
  }

  destroy(): void {
    this.blinkTimer?.remove();
    this.victoryTimer?.remove();
    this.stop('breath', 'scarf', 'sway', 'aim', 'head', 'rig', 'fx');
  }
}
