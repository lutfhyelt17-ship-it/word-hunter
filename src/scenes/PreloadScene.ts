import Phaser from 'phaser';
import { COLORS, SCENES } from '../config/GameConfig';

/**
 * PreloadScene: memuat semua aset (gambar, suara) sambil menampilkan
 * progress bar. Di Phase 1 belum ada aset, tetapi alurnya sudah siap.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.preload);
  }

  preload(): void {
    const { width, height } = this.scale;
    const barW = Math.min(420, width * 0.7);
    const bg = this.add.rectangle(width / 2, height / 2, barW, 18, COLORS.woodDark).setOrigin(0.5);
    const bar = this.add
      .rectangle(bg.x - barW / 2, height / 2, 0, 12, COLORS.gold)
      .setOrigin(0, 0.5);

    this.load.on('progress', (v: number) => {
      bar.width = (barW - 6) * v;
    });
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      console.error('[Preload] gagal memuat aset:', file.key, file.src);
    });

    // Aset akan didaftarkan di sini mulai Phase 2.
  }

  create(): void {
    this.scene.start(SCENES.arena);
  }
}
