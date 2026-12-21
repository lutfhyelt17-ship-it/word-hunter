import { menuPoints, menuPart, prepareHunter } from '../art/menuHunter';
import Phaser from 'phaser';
import { isFaceless } from '../art/artStyle';
import { HUNTER_ART, HUNTER_POINTS } from '../art/hunterArt';
import { HUNTER_KID_ART, HUNTER_KID_POINTS } from '../art/hunterKidArt';
import { artScale } from '../art/TextureFactory';
import { addPart, findArt } from './parts';

export type Expression = 'normal' | 'happy' | 'sad' | 'shout';

/**
 * Hunter: karakter katak pemburu (susunan "rig" untuk animasi).
 *
 *   Hunter (posisi = telapak kaki, skala = unit layout)
 *   └─ rig                    ← lompat / jongkok (animasi seluruh badan)
 *      ├─ scarfPivot          ← syal berkibar (poros: simpul syal)
 *      ├─ legBack, legFront
 *      ├─ torso               ← bernapas (skala dari telapak kaki)
 *      ├─ headRoot → headGroup     ← naik-turun napas → miring/menunduk
 *      └─ aimRoot  → aimGroup      ← naik-turun napas → BIDIK + RECOIL
 *                    ├─ lengan belakang, SENJATA, lengan depan
 *                    └─ muzzleGlow, muzzleFlash (tepat di moncong)
 *
 * Karena tangan, senjata, dan efek moncong berada dalam aimGroup yang
 * sama, semuanya selalu bergerak bersama dan tetap tersambung.
 */
export class Hunter extends Phaser.GameObjects.Container {
  readonly legs: Phaser.GameObjects.Image[];
  readonly rig: Phaser.GameObjects.Container;
  readonly scarfPivot: Phaser.GameObjects.Container;
  readonly torso: Phaser.GameObjects.Container;
  readonly headRoot: Phaser.GameObjects.Container;
  readonly headGroup: Phaser.GameObjects.Container;
  readonly aimRoot: Phaser.GameObjects.Container;
  readonly aimGroup: Phaser.GameObjects.Container;
  readonly weapon: Phaser.GameObjects.Image;
  readonly muzzleFlash: Phaser.GameObjects.Image;
  readonly muzzleGlow: Phaser.GameObjects.Image;
  /** Posisi istirahat (lokal) untuk dikembalikan setelah animasi. */
  readonly rest: { headRootY: number; aimRootY: number };
  /** Posisi moncong relatif terhadap poros bahu (satuan art). */
  readonly muzzleLocal: { x: number; y: number };
  private eyes: Record<'open' | 'happy' | 'sad' | 'blink', Phaser.GameObjects.Image>;
  private mouths: Record<'smile' | 'open' | 'sad', Phaser.GameObjects.Image>;
  private expression: Expression = 'normal';
  private blinking = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    // Gaya faceless memakai titik poros milik hero anak berpeci.
    if (isFaceless) prepareHunter(scene);
    const painted = isFaceless && scene.textures.exists('kid-weapon');
    const P = painted ? menuPoints : isFaceless ? HUNTER_KID_POINTS : HUNTER_POINTS;
    const feet = P.feet;
    const set = isFaceless ? HUNTER_KID_ART : HUNTER_ART;
    const A = (k: string) => findArt(set, k);
    const part: typeof addPart = painted ? (s, parent, asset, anchor) => menuPart(s,parent,asset.key,anchor) : addPart;

    this.rig = scene.add.container(0, 0);
    this.add(this.rig);

    this.scarfPivot = scene.add.container(P.scarfKnot.x - feet.x, P.scarfKnot.y - feet.y);
    part(scene, this.scarfPivot, A('hunter-scarf'), P.scarfKnot);
    this.rig.add(this.scarfPivot);

    const rear = part(scene, this.rig, A('hunter-leg-back'), feet);
    const front = part(scene, this.rig, A('hunter-leg-front'), feet);
    this.legs = [rear,front];

    this.torso = scene.add.container(0, 0);
    part(scene, this.torso, A('hunter-body'), feet);
    this.rig.add(this.torso);

    const neck = P.neck;
    this.headRoot = scene.add.container(neck.x - feet.x, neck.y - feet.y);
    this.headGroup = scene.add.container(0, 0);
    this.headRoot.add(this.headGroup);
    part(scene, this.headGroup, A('hunter-head'), neck);
    this.eyes = {
      open: part(scene, this.headGroup, A('hunter-eyes-open'), neck),
      happy: part(scene, this.headGroup, A('hunter-eyes-happy'), neck),
      sad: part(scene, this.headGroup, A('hunter-eyes-sad'), neck),
      blink: part(scene, this.headGroup, A('hunter-eyes-blink'), neck),
    };
    this.mouths = {
      smile: part(scene, this.headGroup, A('hunter-mouth-smile'), neck),
      open: part(scene, this.headGroup, A('hunter-mouth-open'), neck),
      sad: part(scene, this.headGroup, A('hunter-mouth-sad'), neck),
    };
    part(scene, this.headGroup, A('hunter-hat'), neck);
    this.rig.add(this.headRoot);

    const pivot = P.aimPivot;
    this.aimRoot = scene.add.container(pivot.x - feet.x, pivot.y - feet.y);
    this.aimGroup = scene.add.container(0, 0);
    this.aimRoot.add(this.aimGroup);
    part(scene, this.aimGroup, A('hunter-arm-back'), pivot);
    this.weapon = part(scene, this.aimGroup, A('hunter-weapon'), pivot);
    part(scene, this.aimGroup, A('hunter-arm-front'), pivot);

    this.muzzleLocal = { x: P.muzzle.x - pivot.x, y: P.muzzle.y - pivot.y };
    this.muzzleGlow = scene.add
      .image(this.muzzleLocal.x, this.muzzleLocal.y, 'fx-glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);
    this.muzzleFlash = scene.add
      .image(this.muzzleLocal.x, this.muzzleLocal.y, 'fx-muzzle')
      .setOrigin(24 / 184, 0.5)
      .setVisible(false);
    this.aimGroup.add([this.muzzleGlow, this.muzzleFlash]);
    this.rig.add(this.aimRoot);

    this.rest = { headRootY: this.headRoot.y, aimRootY: this.aimRoot.y };
    this.setExpression('normal');
    scene.add.existing(this);
  }

  /** Skala dasar efek moncong (1 satuan art). */
  get fxScale(): { glow: number; flash: number } {
    return { glow: artScale('fx-glow'), flash: artScale('fx-muzzle') };
  }

  getExpression(): Expression {
    return this.expression;
  }

  setExpression(expr: Expression): void {
    this.expression = expr;
    this.blinking = false;
    const eye = expr === 'happy' ? 'happy' : expr === 'sad' ? 'sad' : 'open';
    const mouth = expr === 'sad' ? 'sad' : expr === 'normal' ? 'smile' : 'open';
    for (const [k, img] of Object.entries(this.eyes)) img.setVisible(k === eye);
    for (const [k, img] of Object.entries(this.mouths)) img.setVisible(k === mouth);
  }

  /** Kedip sekali (hanya saat ekspresi normal/teriak). */
  blink(duration = 110): void {
    if (this.blinking || (this.expression !== 'normal' && this.expression !== 'shout')) return;
    this.blinking = true;
    this.eyes.open.setVisible(false);
    this.eyes.blink.setVisible(true);
    this.scene.time.delayedCall(duration, () => {
      if (!this.blinking) return;
      this.blinking = false;
      this.eyes.blink.setVisible(false);
      this.eyes.open.setVisible(true);
    });
  }

  /** Titik poros bahu di koordinat dunia. */
  getPivotWorldPoint(): Phaser.Math.Vector2 {
    const m = this.aimRoot.getWorldTransformMatrix();
    return new Phaser.Math.Vector2(m.tx, m.ty);
  }

  /** Posisi moncong senjata di koordinat dunia (ikut bidikan & recoil). */
  getMuzzleWorldPoint(out = new Phaser.Math.Vector2()): Phaser.Math.Vector2 {
    const m = this.aimGroup.getWorldTransformMatrix();
    return m.transformPoint(this.muzzleLocal.x, this.muzzleLocal.y, out) as Phaser.Math.Vector2;
  }

  /** Sudut laras senjata di dunia (derajat). */
  getBarrelAngle(): number {
    return this.aimRoot.angle + this.aimGroup.angle;
  }

  /** Skala dunia karakter (= unit layout × skala rig). */
  get worldScale(): number {
    return this.scaleX * this.rig.scaleX;
  }

  /** unit = piksel per satuan art (dari Layout). */
  applyLayout(x: number, y: number, unit: number): void {
    this.setPosition(x, y).setScale(unit);
  }
}
