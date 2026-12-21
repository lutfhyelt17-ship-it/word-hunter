import Phaser from 'phaser';
import { ALL_ART } from '../art';
import { buildTextures } from '../art/TextureFactory';
import { COLORS, SCENES } from '../config/GameConfig';
import { bus } from '../core/EventBus';
import { getViewport } from '../core/services';

/**
 * PreloadScene: membuat semua gambar (SVG → tekstur) sambil menampilkan
 * progress bar, lalu pindah ke arena.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.preload);
  }

  preload(): void {
    this.load.image('menu-hunter', './paint/hero.webp');
    this.load.image('paint-forest', './paint/forest.webp');
    this.load.image('paint-worlds', './paint/worlds.webp');
  }

  create(): void {
    const vp = getViewport();
    const cam = this.cameras.main;
    cam.setZoom(vp.dpr).centerOn(vp.cssWidth / 2, vp.cssHeight / 2);

    const cx = vp.cssWidth / 2;
    const cy = vp.cssHeight / 2;
    const barW = Math.min(360, vp.cssWidth * 0.7);
    this.add.rectangle(cx, cy, barW + 8, 22, COLORS.woodDark).setStrokeStyle(3, 0x3a1d0b);
    const bar = this.add.rectangle(cx - barW / 2, cy, 0, 14, COLORS.gold).setOrigin(0, 0.5);
    this.add
      .text(cx, cy - 34, 'Menyiapkan hutan…', {
        fontFamily: '"Lilita One", sans-serif',
        fontSize: '22px',
        color: '#ffd23f',
      })
      .setOrigin(0.5)
      .setResolution(vp.dpr);

    buildTextures(this.textures, ALL_ART, vp.dpr, (done, total) => {
      bar.width = (barW * done) / total;
    })
      .then((failed) => {
        if (failed.length) console.warn('[Preload] gambar gagal:', failed);
        // Arena dijalankan sebagai latar hidup, lalu Menu Utama menimpanya.
        this.scene.start(SCENES.arena, { mode: 'practice' });
        bus.emit('menu:open', undefined);
      })
      .catch((err) => console.error('[Preload] error:', err));
  }
}
