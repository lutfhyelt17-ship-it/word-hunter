import { settings } from '../systems/Settings';
import Phaser from 'phaser';
import { TARGET_ART, TARGET_POINTS } from '../art/targetArt';
import { artScale } from '../art/TextureFactory';
import { addPart, findArt } from './parts';

/**
 * Target: papan kayu berisi gambar kosakata + papan nama kata Indonesia,
 * dengan 4 sudut bracket bidikan berwarna cyan.
 */
export class Target extends Phaser.GameObjects.Container {
  readonly board: Phaser.GameObjects.Image;
  readonly brackets: Phaser.GameObjects.Image[] = [];
  private item: Phaser.GameObjects.Image | null = null;
  private itemKey = '';
  private cracks: Phaser.GameObjects.Image;
  private label: Phaser.GameObjects.Text;
  private resolution: number;

  constructor(scene: Phaser.Scene, x: number, y: number, resolution: number) {
    super(scene, x, y);
    this.resolution = scene.game.renderer.type === Phaser.CANVAS ? 1 : resolution;
    const base = TARGET_POINTS.base;
    this.board = addPart(scene, this, findArt(TARGET_ART, 'target-board'), base);

    const f = TARGET_POINTS.frame;
    const corners: Array<[number, number, number]> = [
      [f.x, f.y, 0],
      [f.x + f.w, f.y, 90],
      [f.x + f.w, f.y + f.h, 180],
      [f.x, f.y + f.h, 270],
    ];
    for (const [cx, cy, angle] of corners) {
      const b = scene.add
        .image(cx - base.x, cy - base.y, 'target-bracket')
        .setOrigin(10 / 64, 10 / 64)
        .setScale(artScale('target-bracket'))
        .setAngle(angle);
      this.brackets.push(b);
      this.add(b);
    }

    this.cracks = addPart(scene, this, findArt(TARGET_ART, 'target-cracks'), base).setVisible(false);

    const lc = TARGET_POINTS.labelCenter;
    this.label = scene.add
      .text(lc.x - base.x, lc.y - base.y, '', {
        fontFamily: '"Lilita One", sans-serif',
        fontSize: '52px',
        color: '#3a1d0b',
        stroke: '#fff4dc',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setResolution(this.resolution)
      .setAngle(-1);
    this.add(this.label);
    scene.add.existing(this);
  }

  /** Ganti isi target: gambar kosakata + kata bahasa Indonesia. */
  setWord(indonesian: string, itemTextureKey: string): void {
    const base = TARGET_POINTS.base;
    const c = TARGET_POINTS.itemCenter;
    this.item?.destroy();
    const img = this.scene.add.image(c.x - base.x, c.y - base.y, itemTextureKey).setOrigin(0.5);
    const fit = TARGET_POINTS.itemSize / Math.max(img.width, img.height);
    img.setScale(fit);
    this.item = img;
    this.itemKey = itemTextureKey;
    this.addAt(img, 1);

    this.label.setFontSize(52).setText(indonesian);
    // Kata panjang dikecilkan agar tetap muat di papan nama.
    this.label.setScale(1);
    const maxW = TARGET_POINTS.labelMaxWidth;
    if (this.label.width > maxW) this.label.setFontSize(Math.floor(52 * (maxW - 5) / this.label.width));
    this.label.setOrigin(0.5);
  }

  /** Read the label first. The clue appears without delaying input. */
  delayClue(): void {
    const item=this.item;
    if (!item) return;
    const mark=this.scene.add.text(item.x,item.y,'?',{
      fontFamily:'"Lilita One",sans-serif',fontSize:'142px',color:'#226361'
    }).setOrigin(.5);
    this.add(mark);
    item.setVisible(false);
    this.scene.time.delayedCall(1050,()=>{
      mark.destroy();
      if (this.item===item && item.active) item.setVisible(true);
    });
  }

  /** Titik tengah gambar kosakata di koordinat dunia (titik bidik). */
  getAimPoint(out = new Phaser.Math.Vector2()): Phaser.Math.Vector2 {
    const base = TARGET_POINTS.base;
    const c = TARGET_POINTS.itemCenter;
    const m = this.getWorldTransformMatrix();
    return m.transformPoint(c.x - base.x, c.y - base.y, out) as Phaser.Math.Vector2;
  }

  /** Lingkaran area kena di dunia (dipakai Projectile tiap frame). */
  getHitCircle(): { x: number; y: number; r: number } {
    const p = this.getAimPoint();
    return { x: p.x, y: p.y, r: TARGET_POINTS.hitRadius * this.scaleX };
  }

  /**
   * Terkena tembakan: papan retak, gambar berkedip putih, papan tersentak.
   * @param worldPoint titik tabrakan di dunia
   */
  async hit(worldPoint: { x: number; y: number }, angleDeg: number): Promise<void> {
    const base = TARGET_POINTS.base;
    const local = this.getWorldTransformMatrix().applyInverse(worldPoint.x, worldPoint.y);
    const co = TARGET_POINTS.crackOrigin;
    const crackArt = findArt(TARGET_ART, 'target-cracks');
    this.cracks
      .setPosition(crackArt.box[0] - base.x + (local.x - (co.x - base.x)), crackArt.box[1] - base.y + (local.y - (co.y - base.y)))
      .setVisible(true)
      .setAlpha(1);
    this.bringToTop(this.cracks);
    this.bringToTop(this.label);
    this.item?.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => this.item?.clearTint());

    // Papan terdorong searah tembakan lalu bergetar.
    const push = Math.cos(Phaser.Math.DegToRad(angleDeg)) * 10;
    this.scene.tweens.killTweensOf(this);
    await new Promise<void>((resolve) =>
      this.scene.tweens.chain({
        targets: this,
        tweens: [
          { angle: 4, x: this.x + push * this.scaleX, duration: 50, ease: 'Quad.easeOut' },
          { angle: -3, x: this.x, duration: 60, ease: 'Sine.easeInOut' },
          { angle: 2, duration: 50, ease: 'Sine.easeInOut' },
          { angle: 0, duration: 50, ease: 'Sine.easeOut' },
        ],
        onComplete: () => resolve(),
      }),
    );
  }

  /**
   * Hancur: papan pecah menjadi serpihan kayu & bintang, gambar kosakata
   * terlempar ke atas. Setelah ini target tidak terlihat sampai spawn().
   */
  explode(): Promise<void> {
    const scene = this.scene;
    const s = this.scaleX;
    const center = this.getAimPoint();
    const boardCenter = this.getWorldTransformMatrix().transformPoint(0, -(TARGET_POINTS.base.y - 150));

    const burst = scene.add
      .image(center.x, center.y, 'fx-glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.5 * s * artScale('fx-glow'))
      .setDepth(16);
    scene.tweens.add({ targets: burst, scale: 4.2 * s * artScale('fx-glow'), alpha: 0, duration: 380, ease: 'Cubic.easeOut', onComplete: () => burst.destroy() });

    const chips = scene.add
      .particles(boardCenter.x, boardCenter.y, 'fx-chip', {
        x: { min: -150 * s, max: 150 * s },
        y: { min: -110 * s, max: 110 * s },
        speed: { min: 260 * s, max: 760 * s },
        angle: { min: -160, max: -20 },
        gravityY: 1700 * s,
        rotate: { start: 0, end: 540 },
        lifespan: { min: 700, max: 1100 },
        scale: { min: 0.7 * s * artScale('fx-chip'), max: 1.4 * s * artScale('fx-chip') },
        alpha: { start: 1, end: 0, ease: 'Quad.easeIn' },
        emitting: false,
      })
      .setDepth(13);
    chips.explode(22);

    const stars = scene.add
      .particles(center.x, center.y, 'fx-star', {
        speed: { min: 200 * s, max: 820 * s },
        angle: { min: 0, max: 360 },
        gravityY: 500 * s,
        rotate: { min: -180, max: 180 },
        lifespan: { min: 550, max: 900 },
        scale: { start: 1.3 * s * artScale('fx-star'), end: 0 },
        emitting: false,
      })
      .setDepth(17);
    stars.explode(18);

    // Gambar kosakata terlempar ke atas sambil berputar & memudar.
    if (this.item) {
      const flying = scene.add
        .image(center.x, center.y, this.itemKey)
        .setScale(this.item.scaleX * s)
        .setDepth(16);
      scene.tweens.add({
        targets: flying,
        y: center.y - 140 * s,
        angle: Phaser.Math.Between(-200, 200),
        scale: this.item.scaleX * s * 1.3,
        alpha: 0,
        duration: 650,
        ease: 'Cubic.easeOut',
        onComplete: () => flying.destroy(),
      });
    }

    scene.cameras.main.shake(140, 0.005);
    this.setVisible(false);
    this.cracks.setVisible(false);
    scene.time.delayedCall(1200, () => {
      chips.destroy();
      stars.destroy();
    });
    return new Promise((resolve) => scene.time.delayedCall(420, resolve));
  }

  /** Muncul kembali: tiang naik dari tanah dan papan memantul. */
  spawn(indonesian: string, itemTextureKey: string): Promise<void> {
    this.setWord(indonesian, itemTextureKey);
    this.cracks.setVisible(false);
    this.setAngle(0).setVisible(true).setAlpha(1);
    const unit = this.scaleX;
    this.setScale(unit, settings.get().quick ? .95 : .05);
    const s = artScale('target-bracket');
    this.brackets.forEach((b) => b.setAlpha(0).setScale(s * 1.6));
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this,
        scaleY: unit,
        duration: settings.get().quick ? 130 : 390,
        ease: settings.get().quick ? 'Linear' : 'Back.easeOut',
        onComplete: () => resolve(),
      });
      this.scene.tweens.add({ targets: this.brackets, alpha: 1, scale: s, delay: 260, duration: 240, ease: 'Back.easeOut' });
    });
  }

  /** Turun masuk ke tanah tanpa hancur (jawaban salah → lanjut kata berikutnya). */
  retreat(): Promise<void> {
    const unit = this.scaleX;
    this.scene.tweens.killTweensOf(this);
    this.setAngle(0);
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this,
        scaleY: unit * 0.05,
        duration: 220,
        ease: 'Back.easeIn',
        onComplete: () => {
          this.setVisible(false).setScale(unit);
          resolve();
        },
      });
    });
  }

  /** Efek "terkunci": bracket bidikan menyempit & menyala saat dibidik. */
  lockOn(): void {
    const s = artScale('target-bracket');
    for (const b of this.brackets) {
      this.scene.tweens.killTweensOf(b);
      b.setScale(s * 1.5).setAlpha(0.4);
      this.scene.tweens.add({ targets: b, scale: s, alpha: 1, duration: 220, ease: 'Back.easeOut' });
    }
  }

  /** Bergoyang sebentar (sementara, sampai efek tembakan di Phase 4). */
  wobble(): void {
    this.scene.tweens.killTweensOf(this);
    this.setAngle(0);
    this.scene.tweens.add({
      targets: this,
      angle: { from: -3, to: 3 },
      duration: 70,
      yoyo: true,
      repeat: 2,
      onComplete: () => this.setAngle(0),
    });
  }

  applyLayout(x: number, y: number, unit: number): void {
    this.setPosition(x, y).setScale(unit);
  }
}
