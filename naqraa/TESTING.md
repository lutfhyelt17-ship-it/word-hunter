# TESTING — Naqraa

## Ringkas

```bash
cd naqraa
npm run lint
npm run typecheck
npm test
npm run build && npm run test:e2e
```

Atau sekaligus (tanpa e2e): `npm run check`.

## Unit test (Vitest) — `src/**/*.test.ts`

| File | Cakupan |
|---|---|
| `lib/schemas/project.test.ts` | validasi proyek, pesan error, coercion durasi, patch kosong, aturan kata sandi |
| `server/local/crypto.test.ts` | hash scrypt; token sesi: kedaluwarsa, secret salah, payload dipalsukan |
| `server/repository/local.test.ts` | CRUD, isolasi antar pengguna, duplikasi, cari/filter/urut, 10 penulisan paralel, hapus beserta settings |
| `server/providers/status.test.ts` | nilai secret tidak pernah dikembalikan; status terhubung/DEMO/belum terhubung; `NAQRAA_DEMO_MODE=off` |
| `server/providers/text/demo.test.ts` | adapter DEMO berlabel, jumlah ide, durasi total naskah ≈ target, template id/en |
| `server/providers/prompts.test.ts` | output model dibersihkan & dibatasi (panjang, jumlah, durasi) |
| `lib/video/timeline.test.ts` | transisi tumpang tindih, `cut`, perpanjangan oleh voice-over, batas transisi |
| `lib/video/props.test.ts` | ukuran video per rasio & resolusi (selalu genap) |
| `lib/subtitles.test.ts` | pemotongan teks, cue perkiraan, cue dari timestamp kata, format SRT |
| `lib/scene-defaults.test.ts` | normalisasi transisi, kamera, motion rusak |
| `lib/utils.test.ts` | format durasi & tanggal, judul salinan, pencarian |

`server-only` diganti modul kosong saat test (lihat `vitest.config.mts`).

## Uji browser end-to-end — `scripts/e2e.mjs`

Menjalankan build production (`next start`) dalam Mode Lokal dengan folder data sementara dan **tanpa API key**
(teks memakai DEMO berlabel), lalu memakai Chromium (Playwright) untuk 26 langkah:

1. Rute terlindungi → login; API tanpa sesi → 401.
2. Validasi formulir daftar; daftar; empty state; email duplikat → 409.
3. Create Project: validasi, judul opsional, gaya/rasio/durasi, ringkasan, simpan; tetap ada setelah refresh.
4. Ubah nama, duplikasi, cari (tersimpan di URL), filter rasio, hapus dengan konfirmasi.
5. Halaman Integrasi: teks = DEMO, gambar/TTS/STT = “Belum terhubung”.
6. Pengguna lain mendapat 404 untuk proyek orang lain; cookie palsu → 401; navigasi tablet; keluar/masuk.
7. **Alur produksi:** ide DEMO (berlabel) → pilih → naskah → tambah scene & refresh → upload gambar (PNG dibuat
   saat tes) → TTS “Belum terhubung”, upload rekaman WAV (nada sinus dibuat saat tes) → subtitle dari naskah
   (ditandai perkiraan) + SRT valid → timeline motion → brand kit dengan logo.
8. **Render via UI:** tombol unduh tidak muncul sebelum selesai; tunggu job `succeeded`; unduh dan pastikan
   `video/mp4` dengan header `ftyp` yang valid.
9. Tidak ada error console browser yang tak terduga (daftar request gagal dicetak bila ada).

Bila langkah gagal, `e2e-artifacts/failure.png` dan log server/browser dicetak.

Screenshot tersimpan di `e2e-artifacts/` (diabaikan git). Port default 3123 (`E2E_PORT` untuk mengganti).

Chromium: skrip memakai paket `playwright`. Bila belum ada browser di mesin Anda, jalankan
`npx playwright install chromium` sekali. Render memakai `NAQRAA_CHROMIUM_PATH` bila disetel; tanpa itu Remotion
mengunduh Chromium sendiri (butuh internet). Render ±15 detik video memakan waktu sekitar 1 menit.

## Hasil terakhir

- ESLint: 0 error, 0 warning
- TypeScript: lulus
- Vitest: 48/48 lulus
- Build production: lulus
- E2E: 26/26 langkah lulus (termasuk render & unduh MP4)

Belum diuji otomatis: Supabase nyata dan provider AI berbayar (butuh kredensial). Adapter-adapter tersebut ditulis
mengikuti dokumentasi resmi, dan error dari provider dipetakan ke pesan yang aman.
