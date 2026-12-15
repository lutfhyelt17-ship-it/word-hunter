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
| `npm test` | Menjalankan tes unit (logika game, layout, kosakata) |
| `npm run test:e2e` | Memainkan game otomatis di browser (Playwright) di 7 ukuran layar |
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

## Cara bermain

- Game dirancang **landscape (mendatar) 16:9**: katak pemburu di kiri, papan kata di tengah, Boss di kanan, HUD di atas, dan 4 tombol jawaban di bawah.
- Pilih terjemahan bahasa Inggris yang benar → katak menembak, papan hancur, kata diucapkan. Tombol 🔊 di bar pertanyaan memutar ulang kata (setelah salah: memutar jawaban yang benar).
- Komputer: tombol **1–4** untuk menjawab, **Esc** untuk jeda.
- HP Android: miringkan HP. Bila HP tegak saat bermain, game berhenti sejenak dan menawarkan *layar penuh mendatar* atau *tetap main tegak*.
- Tip: di Chrome Android pilih **⋮ → Tambahkan ke layar utama**; game akan terbuka layar penuh dan langsung mendatar.

### Alur belajar
1. **Learn** – lihat & dengar 10 kosakata baru level ini.
2. **Vocabulary Hunt** – tembak ke-10 kata itu.
3. **Boss Battle** – 10/15/20/25/30/35/40/45/50/50 soal dari semua kata Level 1..N; kata yang sering salah, lambat dijawab, atau lama tidak muncul lebih sering keluar.
4. Kalahkan Boss → level berikutnya terbuka. Progres tersimpan di browser.

Angka-angka (jumlah soal, waktu per soal, ambang penguasaan kata, bobot pemilihan soal) ada di `src/config/GameConfig.ts`.

## Upgrade: Mode Suara & tampilan tanpa wajah (cabang `upgrade/faceless-voice`)

**Versi lama tetap aman.** Kode versi sebelumnya ditandai tag Git `classic-v1.0`.
Kembali ke versi lama kapan saja: `git checkout classic-v1.0` (atau di `main`:
`git revert` merge upgrade). Di dalam game, *Pengaturan → Gaya gambar → Klasik*
juga mengembalikan katak & wajah lama tanpa mengubah kode (`?style=classic`
di alamat web untuk mencoba cepat).

### 🎤 Mode Suara (untuk anak yang belum bisa membaca/mengetik)
1. Nyalakan di **Menu → 🎤 Mode Suara** (atau Pengaturan).
2. Gambar muncul dan game **mengucapkan kata Indonesia** ("Kucing").
3. Anak mengetuk 🎤 dan **mengucapkan bahasa Inggrisnya**; game mendengarkan dan memeriksa.
4. Benar → karakter menembak. Belum cocok → "Hampir! Dengarkan lalu ulangi" (kata yang benar diucapkan, **kesempatan ulang pertama gratis**); salah kedua dihitung salah. Hening/tidak terdengar tidak pernah dihukum.

Catatan teknis:
- Memakai Web Speech API (`SpeechRecognition`): terbaik di **Chrome (Android/komputer)**; Firefox tidak mendukung → game otomatis tetap memakai tombol pilihan dan memberi tahu.
- Perlu HTTPS (GitHub Pages sudah) dan izin mikrofon. Suara dikenali oleh layanan pengenal suara milik browser (mis. Google di Chrome); game ini tidak merekam atau menyimpan suara.
- Pencocokan sengaja longgar untuk suara anak: semua alternatif hasil dengar diperiksa, kalimat yang mengandung kata itu diterima, bentuk jamak/kata senada/salah dengar 1–2 huruf diterima — kecuali jika yang terdengar adalah kata LAIN di kurikulum (mis. "hair" untuk "chair"). Logikanya ada di `src/systems/SpeechMatcher.ts` (diuji unit).
- Akurasi pengenalan suara anak kecil tidak sempurna dan tidak bisa diuji otomatis di sini (tes memakai pengenal suara tiruan); uji langsung di HP Android.

### Tampilan tanpa wajah (faceless)
- Pemain = **anak muslim chibi berpeci putih** (baju koko, syal krem, tas petualang, senjata futuristik), wajah polos (`src/art/hunterKidArt.ts`; titik poros sendiri `HUNTER_KID_POINTS`, animasi sama dengan katak). Perasaan ditunjukkan lewat gerak tubuh, pipi merah (senang), dan tetes keringat (sedih).
- 10 Boss dan ilustrasi makhluk hidup (orang, ayam, singa) dibuat tanpa wajah. Dihasilkan skrip `node scripts/make-faceless-art.mjs` ke `src/art/bosses-faceless/` dan `src/art/items-faceless/`; file asli tidak diubah.
- Pengecualian yang disengaja: gambar **mata, telinga, hidung, mulut** sebagai kosakata anggota tubuh tetap utuh, karena gambar itulah yang diajarkan.
- Pemilihan gaya: `src/art/artStyle.ts`.

### Ramah anak (berdasarkan audit UX)
Rujukan: NN/g *Children's UX* (target sentuh besar), Google *Building for kids* (suara + gambar + teks, petunjuk visual ke jawaban benar, ikon), Android *touch target* 48dp, Google Play *Teacher Approved*, riset umpan balik game edukasi (Harvard Reach Every Reader, UCL).
- Tombol jawaban di HP lebih tinggi; tombol kecil (speaker, tutup, lewati, level) minimal 44–48 px.
- Salah → **"HAMPIR!"**, tombol jawaban benar berdenyut & ditunjuk 👆 (bukan stempel teks Inggris). Aturan nyawa tidak berubah.
- Label antarmuka berbahasa Indonesia; bahasa Inggris hanya untuk kata pelajaran.
- Menu Utama berupa **ikon besar**; setiap tombol menu & level **membacakan namanya**.
- **Soal dibacakan** ("Kucing. Apa bahasa Inggrisnya?") di mode tombol — bisa dimatikan di Pengaturan (`src/ui/PromptReader.ts`).
- Layar hasil terbuka dari atas (bintang & skor terlihat), judul Hunt = "HUNT BERHASIL!", keterangan arti "Kata Dikuasai".
- Layar Belajar: tombol **MULAI** selalu terlihat, kartu bisa digulir.

## Progres

- [x] Tahap 1 – Audit proyek
- [x] Tahap 2 – Gameplay HP: 4 pilihan jawaban, tanpa keyboard
- [x] Tahap 3 – Menembak + pengucapan otomatis setelah target hancur
- [x] Tahap 4 – Database 100 kosakata (10 tema)
- [x] Tahap 5 – 10 level (belajar → Vocabulary Hunt) + kunci level
- [x] Tahap 6 – Boss Battle kumulatif (10 Boss) dengan soal bertahap & adaptif
- [x] Tahap 7 – Reward, badge, koin, Vocabulary Review
- [x] Tahap 8 – Suara, animasi, menu lengkap
- [x] Redesain – layout landscape 16:9 bergaya arcade
- [x] Tahap 9 – Pengujian menyeluruh (tes unit + tes e2e di browser)
- [x] Tahap 10 – Penyempurnaan akhir (manifest aplikasi, ikon, tes sebelum deploy)

Versi online: https://lutfhyelt17-ship-it.github.io/word-hunter/

## Menambah / mengubah kosakata

1. Buka `src/data/vocabulary.ts` dan tambahkan satu baris di kategori yang sesuai:
   `w('id', 'Kata Indonesia', 'english', 'KODE_GAMBAR', ['variasi lain'], kesulitan)`.
2. Cari kode gambar di https://openmoji.org (contoh: apel = `1F34E`).
3. Salin gambarnya: `node scripts/import-illustrations.mjs <folder-openmoji>/color/svg`.
4. Jalankan `npm test` — tes akan memberi tahu jika ada yang salah.

## Kredit

Ilustrasi kosakata: [OpenMoji](https://openmoji.org) (CC BY-SA 4.0). Lihat `CREDITS.md`.
