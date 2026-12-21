# Word Hunter 2.0 - Lexoria

Rilis 22 Desember 2026. Versi upgrade pada `/word-hunter/upgrade/` dibangun dari commit `a072c0a6802a85f27845de616fd29c8110a49381` pada cabang `upgrade/lexoria-v2`. Situs utama tetap dibangun dari main.

## Isi pembaruan
- Arena dan karakter faceless selaras dengan menu, ruang tembak lebih lega.
- 100 kosakata, tujuh aktivitas latihan, XP dan pengulangan adaptif.
- Toko dengan koin permainan, enam item, misi harian, lencana dan rentetan hari belajar.
- Cadangan progres, panduan bermain, dan durasi soal boss 7–12 detik.
- Cache offline dalam scope upgrade. Pengucapan bergantung pada dukungan perangkat.

## Pemeriksaan
172 tes unit/integrasi dan TypeScript lulus, Vite berhasil membangun aset; simulasi Chromium mencakup layar ponsel/tablet, toko, cadangan, timer dan offline. Uji perangkat fisik dan seluruh kombinasi level tidak diklaim selesai.

Progress LocalStorage tetap menggunakan skema dan awalan lama. Tidak ada transaksi uang sungguhan. Untuk rollback, pulihkan commit upgrade sebelumnya (`e43c99d4c292e59908c98cefbb67f17ec8de769b`) melalui commit revert, lalu jalankan workflow Pages. Jangan hapus penyimpanan pemain.
