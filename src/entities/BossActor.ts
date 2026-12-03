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
  /** Mode marah (HP Boss tinggal sedikit): berkedip merah & menggeram. */
  private rage = false;
  private rageTween?: Phaser.Tweens.Tween;
  private rageTimer?: Phaser.Time.TimerEvent;
  /** Sedang berkedip putih karena kena tembak (jangan ditimpa warna marah). */
  private flashing = false;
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
      duration: this.rage ? 650 : 1400,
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
    this.flashing = true;
    this.sprite.setTintFill(crit ? 0xffe06a : 0xffffff);
    this.scene.time.delayedCall(crit ? 150 : 90, () => {
      this.flashing = false;
      this.sprite.clearTint();
    });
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
    this.scene.tweens.killTweensOf(this.sprite);
    const k = this.artHeight / BOSS_UNITS;
    const base = this.sprite.scaleX;
    this.sprite.setScale(base);
    // Ancang-ancang (menggeram, badan membesar) → menerjang ke kiri → kembali.
    this.scene.tweens.chain({
      targets: this.sprite,
      tweens: [
        { x: 24 * k, scaleX: base * 1.04, scaleY: base * 1.07, angle: 3, duration: 130, ease: 'Quad.easeOut' },
        { x: -110 * k, scaleX: base * 1.08, scaleY: base * 0.98, angle: -6, duration: 150, ease: 'Quad.easeIn' },
        { x: 0, scaleX: base, scaleY: base, angle: 0, duration: 260, ease: 'Back.easeOut' },
      ],
      onComplete: () => {
        this.sprite.setScale(base);
        this.startIdle();
      },
    });
  }

  /**
   * Mode marah: dipanggil tiap kali status berubah; hanya bereaksi saat
   * nilainya berganti. Boss berkedip kemerahan, bernapas lebih cepat, dan
   * sesekali menggeram (bergetar).
   */
  setRage(on: boolean): void {
    if (on === this.rage || !this.scene) return;
    this.rage = on;
    this.rageTween?.remove();
    this.rageTimer?.remove();
    this.rageTween = undefined;
    this.rageTimer = undefined;
    // Kecepatan napas mengikuti suasana hati.
    if (this.idleTween) this.startIdle();
    if (!on) {
      if (!this.flashing) this.sprite.clearTint();
      return;
    }
    const pulse = { t: 0 };
    this.rageTween = this.scene.tweens.add({
      targets: pulse,
      t: 1,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        if (this.flashing || !this.sprite.visible) return;
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(
          Phaser.Display.Color.ValueToColor(0xffffff),
          Phaser.Display.Color.ValueToColor(0xff6a5a),
          100,
          pulse.t * 100,
        );
        this.sprite.setTint(Phaser.Display.Color.GetColor(c.r, c.g, c.b));
      },
    });
    this.rageTimer = this.scene.time.addEvent({
      delay: 2200,
      loop: true,
      callback: () => this.growl(),
    });
    this.growl();
  }

  /** Getaran singkat "menggeram". */
  private growl(): void {
    if (!this.visible) return;
    this.scene.tweens.add({
      targets: this,
      angle: { from: -2.5, to: 2.5 },
      duration: 55,
      yoyo: true,
      repeat: 3,
      onComplete: () => this.setAngle(0),
    });
  }

  /** Boss kalah: berputar, memudar, lalu jatuh. */
  defeat(): Promise<void> {
    this.setRage(false);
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
    this.rageTween?.remove();
    this.rageTimer?.remove();
    if (this.textureKey && this.scene?.textures.exists(this.textureKey)) {
      this.scene.textures.remove(this.textureKey);
    }
    super.destroy(fromScene);
  }
}
