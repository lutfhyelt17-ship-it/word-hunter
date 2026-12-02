import Phaser from 'phaser';
import { COLORS, SCENES } from '../config/GameConfig';
import { bus } from '../core/EventBus';
import { computeLayout, type ArenaLayout } from '../core/Layout';

/**
 * ArenaScene (versi fondasi Phase 1).
 *
 * Tujuannya membuktikan bahwa:
 * 1. Kanvas Phaser tampil dan mengisi layar.
 * 2. Layout menyesuaikan ukuran/orientasi layar (coba putar HP).
 * 3. Animation loop berjalan halus.
 * 4. UI HTML bisa berkomunikasi dengan game lewat EventBus.
 *
 * Di Phase 2 isi scene ini diganti dengan arena hutan, karakter katak,
 * senjata, dan target yang sesungguhnya.
 */
export class ArenaScene extends Phaser.Scene {
  private layout!: ArenaLayout;
  private world!: Phaser.GameObjects.Container;
  private hunterMarker!: Phaser.GameObjects.Container;
  private targetMarker!: Phaser.GameObjects.Container;
  private pingCount = 0;
  private unsubscribe: Array<() => void> = [];

  constructor() {
    super(SCENES.arena);
  }

  create(): void {
    this.world = this.add.container(0, 0);
    this.hunterMarker = this.makeMarker('POSISI PEMBURU', COLORS.jungleLight);
    this.targetMarker = this.makeMarker('POSISI TARGET', COLORS.orange);

    this.applyLayout(this.scale.width, this.scale.height);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);

    this.unsubscribe.push(bus.on('debug:ping', () => this.onPing()));

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this);
      this.unsubscribe.forEach((u) => u());
      this.unsubscribe = [];
    });

    bus.emit('game:ready', { width: this.scale.width, height: this.scale.height });
  }

  private onResize(size: Phaser.Structs.Size): void {
    this.applyLayout(size.width, size.height);
  }

  private applyLayout(width: number, height: number): void {
    this.layout = computeLayout(width, height);
    const L = this.layout;
    this.cameras.main.setSize(width, height);

    // Gambar ulang latar sederhana (pengganti sementara arena hutan).
    this.world.removeAll(true);
    const g = this.add.graphics();
    g.fillGradientStyle(COLORS.sky, COLORS.sky, COLORS.jungleMid, COLORS.jungleMid, 1);
    g.fillRect(0, 0, width, L.groundY);
    g.fillStyle(COLORS.jungleDark, 1);
    g.fillRect(0, L.groundY, width, height - L.groundY);
    g.fillStyle(COLORS.jungleLight, 1);
    g.fillRect(0, L.groundY - 6 * L.scale, width, 12 * L.scale);
    // Garis batas area permainan (di bawahnya untuk panel jawaban).
    g.lineStyle(2, COLORS.gold, 0.6);
    g.lineBetween(0, L.playHeight, width, L.playHeight);
    this.world.add(g);

    this.placeMarker(this.hunterMarker, L.hunter.x, L.hunter.y, L.scale);
    this.placeMarker(this.targetMarker, L.target.x, L.target.y, L.scale);

    bus.emit('layout:changed', { orientation: L.orientation, width, height });
  }

  private makeMarker(label: string, color: number): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0);
    const disc = this.add.circle(0, -70, 60, color, 0.9).setStrokeStyle(6, COLORS.white);
    const stem = this.add.rectangle(0, -5, 10, 70, COLORS.woodDark);
    const text = this.add
      .text(0, -70, label.replace(' ', '\n'), {
        fontFamily: '"Lilita One", sans-serif',
        fontSize: '20px',
        color: '#ffffff',
        align: 'center',
        stroke: '#3a1d0b',
        strokeThickness: 5,
      })
      .setOrigin(0.5);
    c.add([stem, disc, text]);
    c.setDepth(10);
    return c;
  }

  /** Menaruh penanda + animasi "bernapas" (bukti loop animasi berjalan). */
  private placeMarker(m: Phaser.GameObjects.Container, x: number, y: number, s: number): void {
    this.tweens.killTweensOf(m);
    m.setPosition(x, y).setScale(Math.max(0.45, s));
    this.tweens.add({
      targets: m,
      y: y - 8,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /** Reaksi visual saat tombol tes di UI ditekan. */
  private onPing(): void {
    this.pingCount += 1;
    const { x, y } = this.layout.target;
    const ring = this.add.circle(x, y - 70 * this.layout.scale, 20, COLORS.energy, 0).setDepth(20);
    ring.setStrokeStyle(6, COLORS.energy, 1);
    this.tweens.add({
      targets: ring,
      radius: 120 * Math.max(0.5, this.layout.scale),
      alpha: 0,
      duration: 500,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
    bus.emit('debug:pong', { count: this.pingCount });
  }
}
