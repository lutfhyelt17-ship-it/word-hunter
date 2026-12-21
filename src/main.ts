/**
 * Titik awal aplikasi WORD HUNTER.
 * File ini menyalakan mesin game (Phaser) dan lapisan UI (HTML).
 */
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import './styles/main.css';
import './styles/hud.css';
import './styles/lexoria.css';

import Phaser from 'phaser';
import { COLORS, SCENES } from './config/GameConfig';
import { bus } from './core/EventBus';
import { setViewport } from './core/services';
import { Viewport } from './core/Viewport';
import { ArenaScene } from './scenes/ArenaScene';
import { audio } from './systems/AudioManager';
import { pronunciation } from './systems/PronunciationManager';
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';
import { UIRoot } from './ui/UIRoot';

// Tangkap error yang tidak tertangani supaya terlihat jelas di Console.
window.addEventListener('error', (e) => console.error('[WordHunter] Error:', e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) =>
  console.error('[WordHunter] Promise error:', e.reason),
);

async function start(): Promise<void> {
  // Tunggu font kartun siap agar teks di kanvas tidak memakai font cadangan.
  try {
    await Promise.all([
      document.fonts.load('20px "Lilita One"'),
      document.fonts.load('800 16px "Nunito"'),
    ]);
  } catch {
    /* tetap lanjut dengan font cadangan */
  }

  // "Buka kunci" suara (Web Speech API) persis di sentuhan pertama pemain —
  // lihat catatan di PronunciationManager untuk alasannya.
  const unlockSound = () => {
    pronunciation.unlock();
    audio.unlock();
  };
  window.addEventListener('pointerdown', unlockSound, { once: true, capture: true });
  window.addEventListener('keydown', unlockSound, { once: true, capture: true });

  const viewport = new Viewport();
  setViewport(viewport);

  const ui = new UIRoot();
  ui.applyLayout(viewport.layout);

  const game = new Phaser.Game({
    type: Phaser.AUTO, // WebGL bila tersedia, otomatis fallback ke Canvas
    parent: 'game-container',
    backgroundColor: COLORS.jungleDark,
    // Kanvas = piksel asli layar; diperkecil lewat zoom agar pas di CSS.
    width: viewport.deviceWidth,
    height: viewport.deviceHeight,
    scale: {
      mode: Phaser.Scale.NONE,
      zoom: 1 / viewport.dpr,
    },
    render: {
      antialias: true,
      powerPreference: 'high-performance',
    },
    fps: { target: 60, smoothStep: true },
    scene: [BootScene, PreloadScene, ArenaScene],
  });

  bus.on('viewport:resized', ({ viewport: vp }) => {
    game.scale.resize(vp.deviceWidth, vp.deviceHeight);
    game.scale.setZoom(1 / vp.dpr);
  });

  // Mulai / ulangi permainan dengan mode tertentu.
  bus.on('game:start', ({ mode, levelId, practice }) => {
    const sm = game.scene;
    const data = { mode, levelId, practice };
    if (sm.isActive(SCENES.arena) || sm.isPaused(SCENES.arena)) sm.getScene(SCENES.arena).scene.restart(data);
    else if (sm.isActive(SCENES.preload)) return; // arena dimulai otomatis setelah loading
    else sm.start(SCENES.arena, data);
  });

  // Untuk debugging dari Console browser: ketik window.__WH__
  (window as unknown as { __WH__: unknown }).__WH__ = { game, ui, viewport };
}

start().catch((err) => console.error('[WordHunter] Gagal memulai:', err));

if (import.meta.env.PROD && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  window.addEventListener('load',()=>{
    void navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{
      console.warn('Penyimpanan offline belum tersedia.');
    });
  });
}
