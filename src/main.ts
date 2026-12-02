/**
 * Titik awal aplikasi WORD HUNTER.
 * File ini menyalakan mesin game (Phaser) dan lapisan UI (HTML).
 */
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import './styles/main.css';

import Phaser from 'phaser';
import { COLORS } from './config/GameConfig';
import { storage } from './core/Storage';
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';
import { ArenaScene } from './scenes/ArenaScene';
import { UIRoot } from './ui/UIRoot';

// Tangkap error yang tidak tertangani supaya terlihat jelas di Console.
window.addEventListener('error', (e) => console.error('[WordHunter] Error:', e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) =>
  console.error('[WordHunter] Promise error:', e.reason),
);

async function start(): Promise<void> {
  const ui = new UIRoot();
  ui.mountFoundationCheck();

  // Tunggu font kartun siap agar teks di kanvas tidak memakai font cadangan.
  try {
    await Promise.all([
      document.fonts.load('20px "Lilita One"'),
      document.fonts.load('700 16px "Nunito"'),
    ]);
  } catch {
    /* tetap lanjut dengan font cadangan */
  }

  // Cek penyimpanan: tulis lalu baca kembali.
  const stamp = Date.now();
  storage.save('lastBoot', stamp);
  ui.setCheck(
    'storage',
    storage.load<number>('lastBoot', 0) === stamp,
    'Penyimpanan (LocalStorage) siap',
  );

  const game = new Phaser.Game({
    type: Phaser.AUTO, // WebGL bila tersedia, otomatis fallback ke Canvas
    parent: 'game-container',
    backgroundColor: COLORS.jungleDark,
    scale: {
      mode: Phaser.Scale.RESIZE, // kanvas mengikuti ukuran layar
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      roundPixels: false,
      powerPreference: 'high-performance',
    },
    fps: { target: 60, smoothStep: true },
    scene: [BootScene, PreloadScene, ArenaScene],
  });

  // Untuk debugging dari Console browser: ketik window.__WH_GAME__
  (window as unknown as { __WH_GAME__: Phaser.Game }).__WH_GAME__ = game;
}

start().catch((err) => console.error('[WordHunter] Gagal memulai:', err));
