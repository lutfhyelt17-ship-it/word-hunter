import Phaser from 'phaser';
import { SCENES } from '../config/GameConfig';
import { bus } from '../core/EventBus';
import type { ArenaLayout } from '../core/Layout';
import { getViewport } from '../core/services';
import { ArenaBackground } from '../entities/ArenaBackground';
import { Hunter } from '../entities/Hunter';
import { Target } from '../entities/Target';

/**
 * ArenaScene: arena hutan tempat pemburu menembak target.
 *
 * Phase 2: menampilkan semua elemen visual dan menyusunnya sesuai layar.
 * Animasi (Phase 3) dan mekanisme tembak (Phase 4) ditambahkan berikutnya.
 */
export class ArenaScene extends Phaser.Scene {
  background!: ArenaBackground;
  hunter!: Hunter;
  target!: Target;
  private unsubscribe: Array<() => void> = [];

  constructor() {
    super(SCENES.arena);
  }

  create(): void {
    const vp = getViewport();
    this.background = new ArenaBackground(this);
    this.hunter = new Hunter(this, 0, 0).setDepth(10);
    this.target = new Target(this, 0, 0, vp.dpr * 1.5).setDepth(9);
    this.target.setWord('Apel', 'item-apple');

    this.applyLayout(vp.layout);

    this.unsubscribe.push(
      bus.on('layout:changed', (L) => this.applyLayout(L)),
      bus.on('game:pause', () => this.scene.pause()),
      bus.on('game:resume', () => this.scene.resume()),
      // Sementara (sampai Phase 4): target sedikit bergoyang sebagai tanda
      // jawaban diterima. Penembakan sungguhan dibuat di Phase 4.
      bus.on('answer:submit', () => this.wobbleTarget()),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribe.forEach((u) => u());
      this.unsubscribe = [];
      this.background.destroy();
    });

    bus.emit('target:shown', { indonesian: 'Apel' });
    bus.emit('game:ready', { width: vp.cssWidth, height: vp.cssHeight });
  }

  private applyLayout(L: ArenaLayout): void {
    const vp = getViewport();
    this.cameras.main.setSize(vp.deviceWidth, vp.deviceHeight);
    this.cameras.main.setZoom(vp.dpr).centerOn(L.width / 2, L.height / 2);
    this.background.applyLayout(L);
    this.hunter.applyLayout(L.hunter.x, L.hunter.y, L.unit);
    this.target.applyLayout(L.target.x, L.target.y, L.unit);
  }

  private wobbleTarget(): void {
    this.tweens.killTweensOf(this.target);
    this.target.setAngle(0);
    this.tweens.add({
      targets: this.target,
      angle: { from: -3, to: 3 },
      duration: 70,
      yoyo: true,
      repeat: 2,
      onComplete: () => this.target.setAngle(0),
    });
  }
}
