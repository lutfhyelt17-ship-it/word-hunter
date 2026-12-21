import {settings} from '../systems/Settings';
import Phaser from 'phaser';
import { BG_FAR } from '../art/environmentArt';
import { artScale } from '../art/TextureFactory';
import type { ArenaLayout } from '../core/Layout';

/**
 * ArenaBackground: menyusun lapisan hutan sesuai ukuran layar.
 *  depth 0  latar jauh (langit, tebing, air terjun)
 *  depth 1  pohon tepi kiri & kanan
 *  depth 2  semak
 *  depth 3  tanah
 *  depth 4  batu, jamur, rumput
 *  depth 5  dedaunan sudut atas (di belakang karakter & target)
 */
export class ArenaBackground {
  private far: Phaser.GameObjects.Image;
  private trees: Phaser.GameObjects.Image[];
  private bushes: Phaser.GameObjects.Image[];
  private ground: Phaser.GameObjects.TileSprite;
  private soil: Phaser.GameObjects.Graphics;
  private rock: Phaser.GameObjects.Image;
  private rockSmall: Phaser.GameObjects.Image;
  private mushroom: Phaser.GameObjects.Image;
  private grass: Phaser.GameObjects.Image[];
  private leaves: Phaser.GameObjects.Image[];

  private drift?: Phaser.Tweens.Tween;
  private painted?: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, levelId = 1) {
    const i = levelId - 1;
    if (i > 0 && i < 10 && scene.textures.exists('paint-worlds')) {
      const atlas = scene.textures.get('paint-worlds');
      const name = 'level-' + levelId;
      if (!atlas.has(name)) atlas.add(name,0,(i%2)*561+4,Math.round(Math.floor(i/2)*280.4)+4,553,272);
      this.painted = scene.add.image(0,0,'paint-worlds',name);
    } else if (scene.textures.exists('paint-forest')) {
      this.painted = scene.add.image(0,0,'paint-forest');
    }
    this.painted?.setOrigin(.5,0).setDepth(6);
    const img = (key: string, depth: number, ox = 0.5, oy = 1) =>
      scene.add.image(0, 0, key).setOrigin(ox, oy).setDepth(depth);

    this.far = img('bg-far', 0, 0.5, 0);
    this.trees = [img('env-tree', 1), img('env-tree', 1).setFlipX(true)];
    this.bushes = [img('env-bush', 2), img('env-bush', 2).setFlipX(true), img('env-bush', 2)];
    this.soil = scene.add.graphics().setDepth(3);
    this.ground = scene.add.tileSprite(0, 0, 10, 10, 'env-ground').setOrigin(0, 0).setDepth(3);
    this.rock = img('env-rock', 4);
    this.rockSmall = img('env-rock', 4).setFlipX(true);
    this.mushroom = img('env-mushroom', 4);
    this.grass = [img('env-grass', 4), img('env-grass', 4).setFlipX(true), img('env-grass', 4)];
    this.leaves = [img('env-leaves', 5, 0, 0), img('env-leaves', 5, 0, 0).setFlipX(true)];
  }

  applyLayout(L: ArenaLayout): void {
    const { width: w, height: h, groundY, unit } = L;
    if (this.painted) {
      this.drift?.remove();
      this.painted.setPosition(w/2,0).setDisplaySize(Math.max(w+32,h*1.48),Math.max(h,groundY/.81));
      if (!settings.get().quick) {
        this.drift = this.painted.scene.tweens.add({targets:this.painted,x:w/2-12,duration:7400,ease:'Sine.easeInOut',yoyo:true,repeat:-1});
      }
      return;
    }
    const bgRes = artScale('bg-far');

    // Latar jauh: "cover" — cakrawala gambar pas di garis tanah.
    const s = Math.max(w / BG_FAR.width, (groundY + 30) / BG_FAR.horizon);
    this.far.setScale(s * bgRes).setPosition(w / 2, groundY + 30 - BG_FAR.horizon * s);

    const u = (key: string) => unit * artScale(key);

    // Pohon tepi: setinggi area permainan.
    const treeScale = ((groundY + 40) / 880) * artScale('env-tree');
    const treeOffset = Math.max(0, Math.min(w * 0.06, 60));
    this.trees[0].setScale(treeScale).setPosition(-treeOffset, groundY + 30);
    this.trees[1].setScale(treeScale).setPosition(w + treeOffset, groundY + 30);
    const treeVisible = L.orientation === 'landscape' || w > 480;
    this.trees.forEach((t) => t.setVisible(treeVisible));

    this.bushes[0].setScale(u('env-bush') * 1.1).setPosition(L.hunter.x - 120 * unit, groundY + 8);
    this.bushes[1].setScale(u('env-bush') * 1.2).setPosition(L.target.x + 130 * unit, groundY + 8);
    this.bushes[2].setScale(u('env-bush') * 0.9).setPosition((L.hunter.x + L.target.x) / 2, groundY + 8);

    // Tanah: tepi rumput berulang + tanah gelap sampai bawah layar.
    const tileH = 120 * unit * 0.9;
    this.ground
      .setPosition(0, groundY - 30 * unit * 0.9)
      .setSize(w, tileH)
      .setTileScale(unit * 0.9 * artScale('env-ground'));
    this.soil.clear();
    const soilTop = groundY - 30 * unit * 0.9 + tileH - 1;
    this.soil.fillGradientStyle(0x3f8f2e, 0x3f8f2e, 0x24561f, 0x24561f, 1);
    this.soil.fillRect(0, soilTop, w, Math.max(0, h - soilTop));

    this.rock.setScale(u('env-rock') * 0.75).setPosition(L.hunter.x - 150 * unit, groundY + 14 * unit);
    this.rockSmall.setScale(u('env-rock') * 0.45).setPosition(L.target.x - 200 * unit, groundY + 12 * unit);
    this.mushroom.setScale(u('env-mushroom') * 0.8).setPosition(L.target.x + 210 * unit, groundY + 10 * unit);
    this.mushroom.setVisible(L.target.x + 260 * unit < w + 40);
    this.grass[0].setScale(u('env-grass') * 0.8).setPosition(L.hunter.x + 110 * unit, groundY + 16 * unit);
    this.grass[1].setScale(u('env-grass') * 0.7).setPosition(L.target.x - 150 * unit, groundY + 16 * unit);
    this.grass[2].setScale(u('env-grass') * 0.9).setPosition(w * 0.04, groundY + 20 * unit);

    // Dedaunan di sudut atas: bingkai dekoratif di belakang karakter.
    const leafScale = Math.min(0.6, Math.max(0.3, unit * 0.62)) * artScale('env-leaves');
    this.leaves[0].setScale(leafScale).setPosition(-10, L.hudHeight - 34);
    this.leaves[1].setScale(leafScale).setOrigin(1, 0).setPosition(w + 10, L.hudHeight - 34);
  }

  destroy(): void {
    this.drift?.remove();
    this.painted?.destroy();
    const all: Phaser.GameObjects.GameObject[] = [
      this.far, ...this.trees, ...this.bushes, this.ground, this.soil,
      this.rock, this.rockSmall, this.mushroom, ...this.grass, ...this.leaves,
    ];
    all.forEach((o) => o.destroy());
  }
}
