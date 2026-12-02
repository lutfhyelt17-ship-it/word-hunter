import Phaser from 'phaser';
import { HUNTER_ART, HUNTER_POINTS } from '../art/hunterArt';
import { addPart, findArt } from './parts';

export type Expression = 'normal' | 'happy' | 'sad' | 'shout';

/**
 * Hunter: karakter katak pemburu.
 *
 * Struktur (dari belakang ke depan):
 *   root (titik acuan = telapak kaki)
 *   ├─ scarf, legBack, legFront
 *   ├─ torso  (body)                ← bisa "bernapas" (Phase 3)
 *   ├─ headGroup (poros leher)      ← kepala, mata, mulut, topi
 *   └─ aimGroup  (poros bahu)       ← lengan belakang, SENJATA, lengan depan
 *
 * aimGroup memastikan tangan, senjata, dan moncong selalu bergerak bersama,
 * sehingga proyektil (Phase 4) keluar tepat dari moncong.
 */
export class Hunter extends Phaser.GameObjects.Container {
  readonly torso: Phaser.GameObjects.Container;
  readonly headGroup: Phaser.GameObjects.Container;
  readonly aimGroup: Phaser.GameObjects.Container;
  readonly weapon: Phaser.GameObjects.Image;
  private eyes: Record<'open' | 'happy' | 'sad', Phaser.GameObjects.Image>;
  private mouths: Record<'smile' | 'open' | 'sad', Phaser.GameObjects.Image>;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    const feet = HUNTER_POINTS.feet;
    const A = (k: string) => findArt(HUNTER_ART, k);

    addPart(scene, this, A('hunter-scarf'), feet);
    addPart(scene, this, A('hunter-leg-back'), feet);

    // Lengan belakang dipasang di aimGroup tetapi aimGroup ditaruh di depan
    // tubuh; agar lengan belakang tetap "di belakang", dia punya container
    // sendiri yang ikut diputar bersama aimGroup.
    this.torso = scene.add.container(0, 0);
    addPart(scene, this.torso, A('hunter-leg-front'), feet);
    addPart(scene, this.torso, A('hunter-body'), feet);
    this.add(this.torso);

    const neck = HUNTER_POINTS.neck;
    this.headGroup = scene.add.container(neck.x - feet.x, neck.y - feet.y);
    addPart(scene, this.headGroup, A('hunter-head'), neck);
    this.eyes = {
      open: addPart(scene, this.headGroup, A('hunter-eyes-open'), neck),
      happy: addPart(scene, this.headGroup, A('hunter-eyes-happy'), neck),
      sad: addPart(scene, this.headGroup, A('hunter-eyes-sad'), neck),
    };
    this.mouths = {
      smile: addPart(scene, this.headGroup, A('hunter-mouth-smile'), neck),
      open: addPart(scene, this.headGroup, A('hunter-mouth-open'), neck),
      sad: addPart(scene, this.headGroup, A('hunter-mouth-sad'), neck),
    };
    addPart(scene, this.headGroup, A('hunter-hat'), neck);
    this.add(this.headGroup);

    const pivot = HUNTER_POINTS.aimPivot;
    this.aimGroup = scene.add.container(pivot.x - feet.x, pivot.y - feet.y);
    addPart(scene, this.aimGroup, A('hunter-arm-back'), pivot);
    this.weapon = addPart(scene, this.aimGroup, A('hunter-weapon'), pivot);
    addPart(scene, this.aimGroup, A('hunter-arm-front'), pivot);
    this.add(this.aimGroup);

    this.setExpression('normal');
    scene.add.existing(this);
  }

  setExpression(expr: Expression): void {
    const eye = expr === 'happy' ? 'happy' : expr === 'sad' ? 'sad' : 'open';
    const mouth = expr === 'sad' ? 'sad' : expr === 'normal' ? 'smile' : 'open';
    for (const [k, img] of Object.entries(this.eyes)) img.setVisible(k === eye);
    for (const [k, img] of Object.entries(this.mouths)) img.setVisible(k === mouth);
  }

  /** Posisi moncong senjata di koordinat dunia (dipakai Phase 4). */
  getMuzzleWorldPoint(out = new Phaser.Math.Vector2()): Phaser.Math.Vector2 {
    const p = HUNTER_POINTS;
    const m = this.aimGroup.getWorldTransformMatrix();
    return m.transformPoint(p.muzzle.x - p.aimPivot.x, p.muzzle.y - p.aimPivot.y, out) as Phaser.Math.Vector2;
  }

  /** unit = piksel per satuan art (dari Layout). */
  applyLayout(x: number, y: number, unit: number): void {
    this.setPosition(x, y).setScale(unit);
  }
}
