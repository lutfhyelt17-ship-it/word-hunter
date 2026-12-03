import Phaser from 'phaser';
import { BOSS_UNITS, ensureBossTexture } from '../art/bossArt';

/**
 * BossActor: karakter Boss yang berdiri di sisi KANAN arena selama Boss
 * Battle, di belakang papan kata. Pemburu katak menembak dari kiri; setiap
 * tembakan yang mengenai papan membuat Boss terpental & berkedip merah.
 *
 * Gambar Boss dimuat saat pertarungan dimulai dan teksturnya dibuang lagi
 * saat scene berakhir, jadi hanya satu Boss yang memakai memori.
 */
export class BossActor extends Phaser.GameObjects.Container {
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private idleTween?: Phaser.Tweens.Tween;
  private textureKey: string | null = null;
  /** Tinggi Boss dalam satuan art — disesuaikan agar muat di layar. */
  private artHeight = BOSS_UNITS;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);
    // Bayangan kontak tipis di tempat Boss bertemu papan kata.
    this.shadow = scene.add.ellipse(0, 0, 320, 70, 0x12301c, 0.18).setOrigin(0.5);
    this.sprite = scene.add.image(0, 0, '__MISSING').setOrigin(0.5, 1).setVisible(false);
    this.add([this.shadow, this.sprite]);
    this.setVisible(false);
    scene.add.existing(this);
  }

  /** Muat gambar Boss lalu munculkan dengan animasi masuk. */
  async load(icon: string, dpr: number): Promise<void> {
    const key = await ensureBossTexture(this.scene.textures, icon, dpr);
    if (!key || !this.scene) return;
    this.textureKey = key;
    this.sprite.setTexture(key).setVisible(true);
    this.applyFit();
    this.setVisible(true);
    this.enter();
  }

  /** Skala gambar agar tingginya tepat `artHeight` satuan art. */
  private applyFit(): void {
    if (!this.textureKey || !this.scene.textures.exists(this.textureKey)) return;
    const src = this.scene.textures.get(this.textureKey).getSourceImage();
    this.sprite.setScale(this.artHeight / Math.max(src.width, src.height, 1));
  }

  /** Animasi masuk: Boss melompat turun & mengaum. */
  private enter(): void {
    this.sprite.setAlpha(0);
    this.sprite.y = -this.artHeight * 0.5;
    this.scene.tweens.add({ targets: this.sprite, alpha: 1, y: 0, duration: 420, ease: 'Back.easeOut' });
    this.scene.tweens.add({
      targets: this.shadow,
      scaleX: { from: 0.4, to: 1 },
      alpha: { from: 0, to: 0.18 },
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => this.startIdle(),
    });
  }

  /** Nafas pelan naik-turun supaya Boss terasa hidup. */
  private startIdle(): void {
    this.idleTween?.remove();
    this.idleTween = this.scene.tweens.add({
      targets: this.sprite,
      y: -this.artHeight * 0.035,
      duration: 1400,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
  }

  private stopIdle(): void {
    this.idleTween?.remove();
    this.idleTween = undefined;
    this.sprite.y = 0;
  }

  /** Boss kena tembak: terpental ke kanan + berkedip. Crit lebih keras. */
  hit(crit: boolean): void {
    if (!this.visible) return;
    const push = (crit ? 70 : 38) * (this.artHeight / BOSS_UNITS);
    this.sprite.setTintFill(crit ? 0xffe06a : 0xffffff);
    this.scene.time.delayedCall(crit ? 150 : 90, () => this.sprite.clearTint());
    this.scene.tweens.add({
      targets: this.sprite,
      x: push,
      angle: crit ? 7 : 4,
      duration: crit ? 130 : 100,
      ease: 'Quad.easeOut',
      yoyo: true,
      onComplete: () => {
        this.sprite.x = 0;
        this.sprite.angle = 0;
      },
    });
  }

  /** Boss menyerang balik (pemain salah / waktu habis): menerjang ke kiri. */
  attack(): void {
    if (!this.visible) return;
    this.stopIdle();
    const lunge = -90 * (this.artHeight / BOSS_UNITS);
    this.scene.tweens.add({
      targets: this.sprite,
      x: lunge,
      scaleX: this.sprite.scaleX * 1.06,
      duration: 170,
      ease: 'Quad.easeIn',
      yoyo: true,
      onComplete: () => {
        this.sprite.x = 0;
        this.startIdle();
      },
    });
  }

  /** Boss kalah: berputar, memudar, lalu jatuh. */
  defeat(): Promise<void> {
    this.stopIdle();
    if (!this.visible) return Promise.resolve();
    return new Promise((resolve) => {
      this.scene.tweens.add({ targets: this.shadow, alpha: 0, duration: 600 });
      this.scene.tweens.add({
        targets: this.sprite,
        angle: 82,
        alpha: 0,
        y: this.artHeight * 0.18,
        duration: 650,
        ease: 'Cubic.easeIn',
        onComplete: () => resolve(),
      });
    });
  }

  /** Boss menang (pemain kehabisan nyawa): melompat gembira. */
  celebrate(): void {
    if (!this.visible) return;
    this.stopIdle();
    this.scene.tweens.add({
      targets: this.sprite,
      y: -this.artHeight * 0.12,
      duration: 230,
      ease: 'Quad.easeOut',
      yoyo: true,
      repeat: 2,
      onComplete: () => this.startIdle(),
    });
  }

  /**
   * Posisi & ukuran mengikuti layout arena. Boss berdiri di titik target
   * (sisi kanan), tapi tingginya dibatasi agar kepalanya tidak tertutup HUD.
   */
  applyLayout(x: number, y: number, unit: number, maxHeightPx: number): void {
    const maxUnits = Math.max(170, maxHeightPx / Math.max(unit, 0.0001));
    this.artHeight = Math.min(BOSS_UNITS, maxUnits);
    this.setPosition(x, y).setScale(unit);
    this.applyFit();
    this.shadow.setSize(this.artHeight * 0.55, this.artHeight * 0.12);
    if (this.visible && !this.idleTween) this.startIdle();
  }

  destroy(fromScene?: boolean): void {
    this.idleTween?.remove();
    if (this.textureKey && this.scene?.textures.exists(this.textureKey)) {
      this.scene.textures.remove(this.textureKey);
    }
    super.destroy(fromScene);
  }
}
