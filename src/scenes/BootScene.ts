import Phaser from 'phaser';
import { SCENES } from '../config/GameConfig';

/**
 * BootScene: scene pertama. Menyiapkan pengaturan dasar lalu
 * langsung pindah ke PreloadScene.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.boot);
  }

  create(): void {
    // Hanya satu sentuhan/klik yang diproses sekaligus (lebih stabil di HP).
    this.input.addPointer(0);
    this.scene.start(SCENES.preload);
  }
}
