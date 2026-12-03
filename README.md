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

Fase awal (selesai): setup, visual, animasi, menembak, sistem kosakata & gameplay dasar.

Rencana revisi (Master Prompt Final):

- [x] Tahap 1 – Audit proyek
- [x] Tahap 2 – Gameplay HP: 4 pilihan jawaban, tanpa keyboard
- [x] Tahap 3 – Menembak + pengucapan otomatis setelah target hancur
- [ ] Tahap 4 – Database 100 kosakata (10 tema)
- [ ] Tahap 5 – 10 level (belajar → Vocabulary Hunt) + kunci level
- [ ] Tahap 6 – Boss Battle kumulatif (10 Boss)
- [ ] Tahap 7 – Reward, badge, koin, Vocabulary Review
- [ ] Tahap 8 – Suara, animasi, menu lengkap
- [ ] Tahap 9 – Pengujian menyeluruh
- [ ] Tahap 10 – Penyempurnaan akhir

## Menambah / mengubah kosakata

1. Buka `src/data/vocabulary.ts` dan tambahkan satu baris di kategori yang sesuai:
   `w('id', 'Kata Indonesia', 'english', 'KODE_GAMBAR', ['variasi lain'], kesulitan)`.
2. Cari kode gambar di https://openmoji.org (contoh: apel = `1F34E`).
3. Salin gambarnya: `node scripts/import-illustrations.mjs <folder-openmoji>/color/svg`.
4. Jalankan `npm test` — tes akan memberi tahu jika ada yang salah.

## Kredit

Ilustrasi kosakata: [OpenMoji](https://openmoji.org) (CC BY-SA 4.0). Lihat `CREDITS.md`.
