import Phaser from 'phaser';
import { SCENES } from '../config/GameConfig';
import { bus } from '../core/EventBus';
import type { ArenaLayout } from '../core/Layout';
import { getViewport } from '../core/services';
import { ArenaBackground } from '../entities/ArenaBackground';
import { Hunter } from '../entities/Hunter';
import { HunterAnimator } from '../entities/HunterAnimator';
import { Target } from '../entities/Target';

/**
 * ArenaScene: arena hutan tempat pemburu menembak target.
 *
 * Phase 3: karakter hidup (napas, kedip, syal berkibar) dan menekan SHOOT
 * menjalankan animasi bidik → tembak → recoil. Proyektil & tabrakan
 * ditambahkan di Phase 4; pemeriksaan jawaban di Phase 5.
 */
export class ArenaScene extends Phaser.Scene {
  background!: ArenaBackground;
  hunter!: Hunter;
  anim!: HunterAnimator;
  target!: Target;
  private busy = false;
  private unsubscribe: Array<() => void> = [];

  constructor() {
    super(SCENES.arena);
  }

  create(): void {
    const vp = getViewport();
    this.busy = false;
    this.background = new ArenaBackground(this);
    this.hunter = new Hunter(this, 0, 0).setDepth(10);
    this.target = new Target(this, 0, 0, vp.dpr * 1.5).setDepth(9);
    this.target.setWord('Apel', 'item-apple');
    this.applyLayout(vp.layout);
    this.anim = new HunterAnimator(this, this.hunter);

    this.unsubscribe.push(
      bus.on('layout:changed', (L) => this.applyLayout(L)),
      bus.on('game:pause', () => this.scene.pause()),
      bus.on('game:resume', () => this.scene.resume()),
      bus.on('answer:submit', () => void this.shootDemo()),
      bus.on('debug:anim', ({ name }) => void this.runAnimation(name)),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribe.forEach((u) => u());
      this.unsubscribe = [];
      this.anim.destroy();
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

  private setBusy(busy: boolean): void {
    this.busy = busy;
    bus.emit('hunter:busy', { busy });
  }

  /** Urutan tembak (versi Phase 3 — tanpa proyektil). */
  private async shootDemo(): Promise<void> {
    if (this.busy) return;
    this.setBusy(true);
    try {
      this.target.lockOn();
      await this.anim.aimAt(this.target.getAimPoint());
      await this.anim.fire(() => this.time.delayedCall(140, () => this.target.wobble()));
      await this.anim.happy(250);
    } finally {
      this.setBusy(false);
    }
  }

  /** Dipakai alat uji animasi. */
  private async runAnimation(name: string): Promise<void> {
    if (this.busy && name !== 'idle') return;
    switch (name) {
      case 'idle':
        await this.anim.idle();
        break;
      case 'aim':
        this.target.lockOn();
        await this.anim.aimAt(this.target.getAimPoint());
        break;
      case 'shoot':
        await this.shootDemo();
        break;
      case 'happy':
        await this.anim.happy();
        break;
      case 'sad':
        await this.anim.sad();
        break;
      case 'victory':
        await this.anim.victory();
        break;
      case 'defeat':
        await this.anim.defeat();
        break;
    }
  }
}
