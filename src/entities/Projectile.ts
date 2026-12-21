import { settings } from '../systems/Settings';
import {progress} from '../systems/ProgressStore';
import Phaser from 'phaser';
import { artScale } from '../art/TextureFactory';
import type { Vec } from '../core/aimMath';
import { lerp, segmentCircleHit } from '../core/collision';

export interface HitTarget {
  /** Lingkaran area kena di koordinat dunia (dibaca ulang tiap frame). */
  getHitCircle(): { x: number; y: number; r: number };
}

export interface ProjectileResult {
  hit: boolean;
  /** Titik tabrakan di dunia (atau posisi terakhir bila meleset). */
  point: Vec;
  /** Arah terbang terakhir (derajat). */
  angle: number;
}

/**
 * Proyektil energi.
 *
 * - Muncul TEPAT di moncong senjata (posisi diberikan oleh HunterAnimator).
 * - Terbang menuju target; arah dikoreksi tiap frame sehingga tetap kena
 *   walau layar berputar/berubah ukuran saat proyektil di udara.
 * - Tabrakan dicek dengan sapuan garis (lihat core/collision.ts).
 * - Batas waktu & batas layar mencegah game macet bila terjadi hal aneh.
 */
export class Projectile extends Phaser.GameObjects.Container {
  private bolt: Phaser.GameObjects.Image;
  private glow: Phaser.GameObjects.Image;
  private trail: Phaser.GameObjects.Particles.ParticleEmitter;
  private target: HitTarget;
  private speed: number;
  private age = 0;
  private done = false;
  private resolve!: (r: ProjectileResult) => void;
  readonly result: Promise<ProjectileResult>;
  /** Batas waktu terbang (ms). */
  static readonly MAX_LIFETIME = 2000;

  constructor(scene: Phaser.Scene, from: Vec, angleDeg: number, target: HitTarget, worldScale: number) {
    super(scene, from.x, from.y);
    this.target = target;
    this.result = new Promise((r) => (this.resolve = r));

    const s = worldScale;
    this.glow = scene.add
      .image(0, 0, 'fx-glow')
      .setScale(0.75 * s * artScale('fx-glow'))
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.9);
    this.bolt = scene.add.image(0, 0, 'fx-bolt').setOrigin(170 / 200, 0.5).setScale(0.95 * s * artScale('fx-bolt'));
    this.add([this.glow, this.bolt]);
    this.setAngle(angleDeg);

    // Ekor percikan yang ditinggalkan di belakang proyektil.
    this.trail = scene.add
      .particles(0, 0, 'fx-spark', {
        follow: this,
        frequency: 16,
        lifespan: 260,
        speed: { min: 10, max: 60 },
        scale: { start: 0.9 * s * artScale('fx-spark'), end: 0 },
        alpha: { start: 0.9, end: 0 },
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(14);

    // Kecepatan: cukup cepat agar terasa "tembakan", cukup lambat agar
    // terlihat jelas terbang (±0,3 detik melintasi arena).
    const c = target.getHitCircle();
    const dist = Math.hypot(c.x - from.x, c.y - from.y);
    this.speed = Math.max(120, (dist - c.r) / (settings.get().quick ? .115 : .245));

    if(progress.get().rewards.worn.includes('trail')){
      this.trail.setParticleTint(0xffcf37);
      this.trail.setFrequency(8);
      this.bolt.setTint(0xffd23e);
      const spark=scene.add.star(0,0,5,4*s,14*s,0xffde4d).setStrokeStyle(1,0xffffff);
      this.add(spark);
    }
    this.setDepth(15);
    scene.add.existing(this);
    scene.sys.updateList.add(this);
  }

  preUpdate(_time: number, delta: number): void {
    if (this.done) return;
    const dt = Math.min(delta, 50) * this.scene.time.timeScale;
    this.age += dt;

    const c = this.target.getHitCircle();
    const p0 = { x: this.x, y: this.y };
    const dir = Math.atan2(c.y - p0.y, c.x - p0.x);
    const step = (this.speed * dt) / 1000;
    const p1 = { x: p0.x + Math.cos(dir) * step, y: p0.y + Math.sin(dir) * step };
    this.setAngle(Phaser.Math.RadToDeg(dir));

    const t = segmentCircleHit(p0, p1, c, c.r);
    if (t !== null) {
      const hitPoint = lerp(p0, p1, t);
      this.setPosition(hitPoint.x, hitPoint.y);
      this.finish({ hit: true, point: hitPoint, angle: this.angle });
      return;
    }
    this.setPosition(p1.x, p1.y);
    this.glow.setScale(this.glow.scaleX * (1 + 0.04 * Math.sin(this.age / 30)));

    const cam = this.scene.cameras.main.worldView;
    const out = !Phaser.Geom.Rectangle.Contains(cam, this.x, this.y) && this.age > 200;
    if (out || this.age > Projectile.MAX_LIFETIME) {
      this.finish({ hit: false, point: { x: this.x, y: this.y }, angle: this.angle });
    }
  }

  private finish(result: ProjectileResult): void {
    this.done = true;
    this.trail.stop();
    this.scene.time.delayedCall(300, () => this.trail.destroy());
    this.resolve(result);
    this.destroy();
  }
}
