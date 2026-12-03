# 🎯 WORD HUNTER – English Vocabulary Shooting Game

Game edukasi untuk belajar kosakata bahasa Inggris dengan cara menembak target.
Dibuat dengan **Phaser 3 + TypeScript + Vite**.

## Cara menjalankan (di komputer)

1. Pasang **Node.js** versi 20 atau lebih baru dari https://nodejs.org
2. Buka terminal di folder `word-hunter`, lalu pasang dependensi (cukup sekali):
   ```bash
   npm install
   ```
3. Jalankan game:
   ```bash
   npm run dev
   ```
4. Buka alamat `http://localhost:5173` di browser.
   Untuk mencoba di HP Android (satu jaringan Wi-Fi), buka alamat **Network** yang muncul di terminal.

## Perintah penting

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan game untuk pengembangan (otomatis refresh saat file berubah) |
| `npm test` | Menjalankan tes otomatis |
| `npm run build` | Membuat versi production di folder `dist/` |
| `npm run preview` | Mencoba hasil build production |
| `npm run check` | Cek tipe + tes + build sekaligus |

## Struktur folder

```
word-hunter/
├── index.html            Halaman utama (wadah kanvas game + UI)
├── public/assets/        Gambar & suara game
├── docs/                 Gambar referensi desain
└── src/
    ├── main.ts           Titik awal: menyalakan Phaser + UI
    ├── config/           Pengaturan global (warna, aturan, nama scene)
    ├── core/             Fondasi: EventBus, Storage, Layout responsif
    ├── scenes/           Scene Phaser (Boot, Preload, Arena)
    ├── art/              Semua gambar (SVG dalam kode) + pembuat tekstur
    ├── entities/         Karakter, senjata, target, latar hutan
    ├── systems/          Validasi jawaban, skor, timer, level, suara (Phase 5–8)
    ├── data/             Database kosakata & level (Phase 5)
    ├── ui/               UI HTML: HUD, input, menu
    └── styles/           CSS
```

## Progres

- [x] Phase 1 – Project Setup
- [x] Phase 2 – Visual Design
- [x] Phase 3 – Character & Weapon Animation
- [ ] Phase 4 – Shooting Mechanics
- [ ] Phase 5 – Vocabulary System
- [ ] Phase 6 – Gameplay System
- [ ] Phase 7 – Game Modes
- [ ] Phase 8 – Audio & Effects
- [ ] Phase 9 – Menus & Results
- [ ] Phase 10 – Testing & Optimization
- [ ] Phase 11 – Deployment
