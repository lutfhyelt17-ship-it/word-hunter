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
  private label: Phaser.GameObjects.Text;
  private resolution: number;

  constructor(scene: Phaser.Scene, x: number, y: number, resolution: number) {
    super(scene, x, y);
    this.resolution = resolution;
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
    this.addAt(img, 1);

    this.label.setText(indonesian);
    // Kata panjang dikecilkan agar tetap muat di papan nama.
    this.label.setScale(1);
    const maxW = TARGET_POINTS.labelMaxWidth;
    if (this.label.width > maxW) this.label.setScale(maxW / this.label.width);
  }

  /** Titik tengah gambar kosakata di koordinat dunia (titik bidik). */
  getAimPoint(out = new Phaser.Math.Vector2()): Phaser.Math.Vector2 {
    const base = TARGET_POINTS.base;
    const c = TARGET_POINTS.itemCenter;
    const m = this.getWorldTransformMatrix();
    return m.transformPoint(c.x - base.x, c.y - base.y, out) as Phaser.Math.Vector2;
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
