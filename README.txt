MYLAPORAN - VERSI FONDASI + DASHBOARD VISUAL

CARA MENJALANKAN:
1. Ekstrak folder MyLaporan.
2. Buka folder di VS Code.
3. Jalankan index.html menggunakan ekstensi Live Server.
4. Untuk menguji PWA/service worker, gunakan localhost melalui Live Server atau hosting HTTPS.

FITUR YANG SUDAH AKTIF:
- Navigasi lima halaman.
- Mode gelap/terang.
- Profil nama sederhana.
- CRUD jurnal.
- CRUD catatan.
- Membuat laporan teks dari jurnal tersimpan berdasarkan bulan.
- Unduh laporan .txt.
- Upload, unduh, dan hapus file brankas.
- Penyimpanan IndexedDB.
- Dashboard dengan grafik jurnal 7 hari terakhir.
- Diagram donat komposisi jurnal, catatan, laporan, dan berkas.
- Ikon aplikasi PNG ukuran 192x192 dan 512x512 untuk PWA.
- Fondasi PWA dan cache offline.

CATATAN:
- Data tersimpan di browser/perangkat yang digunakan. Menghapus data situs/browser dapat menghapus data aplikasi.
- Grafik mengambil data asli dari jurnal dan penyimpanan lokal, bukan data contoh. Grafik akan terisi setelah kamu menambahkan data.
- Ini belum merupakan versi produksi dan belum memiliki autentikasi PIN, enkripsi database, AI backend, ekspor DOCX/PDF, maupun sinkronisasi.
- AI membutuhkan backend aman. Jangan menaruh API key di JavaScript frontend.
- Google Fonts pada CSS memerlukan internet; tampilan tetap menggunakan font sistem jika offline.
