# Plan: Fitur kolom peta pada tabel data kunjungan

## Context
- Halaman data kunjungan aplikasi berada di `src/app/components/DataKunjunganContent.tsx`.
- Tabel sudah menampilkan `Latitude` dan `Longitude`, tetapi belum ada aksi untuk membuka peta.
- Data `latitude` dan `longitude` sudah tersedia dari service (`src/services/dataKunjunganService.ts`) dan sudah dipakai di baris tabel.

## Goal
- Menambahkan kolom baru `Peta` pada tabel data kunjungan.
- Menyediakan tombol per baris untuk membuka Google Maps berdasarkan koordinat baris tersebut.
- Jika koordinat tidak tersedia, kolom `Peta` menampilkan `-` tanpa tombol.

## Detailed Specifications
- File yang diubah:
  - `src/app/components/DataKunjunganContent.tsx`
- Function/helper yang ditambahkan:
  - Helper lokal untuk membangun URL Google Maps dari `latitude` dan `longitude`.
  - Handler lokal untuk membuka URL Google Maps di tab/window baru saat tombol diklik.
- Perubahan spesifik pada tabel:
  - Tambahkan header kolom baru bernama `Peta` di daftar header tabel.
  - Tambahkan cell kolom `Peta` untuk setiap baris:
    - Jika `item.latitude` dan `item.longitude` valid (angka), render tombol `Lihat Peta`.
    - Jika salah satu/dua nilai kosong, render `-`.
  - Sesuaikan `colSpan` pada row kosong/loading agar jumlah kolom tetap sinkron.
- Behavior tombol:
  - URL target: `https://www.google.com/maps?q=<latitude>,<longitude>`.
  - Klik tombol membuka URL dengan `window.open(url, "_blank", "noopener,noreferrer")`.
- Styling UI:
  - Gunakan gaya tombol kecil konsisten dengan tombol lain di tabel (kelas utilitas Tailwind serupa tombol `Lihat` pada kolom `Bukti`).
  - Pastikan teks kolom dan alignment tetap konsisten dengan tabel saat ini.

## Implementation Checklist
1. Update `src/app/components/DataKunjunganContent.tsx` dengan helper pembentuk URL Google Maps dari pasangan `latitude`/`longitude`.
2. Tambahkan handler klik untuk membuka Google Maps di tab baru dengan opsi keamanan `noopener,noreferrer`.
3. Tambahkan label kolom `Peta` pada array header tabel di `DataKunjunganContent`.
4. Tambahkan rendering cell `Peta` pada setiap baris tabel:
5. Untuk baris dengan koordinat valid, render tombol `Lihat Peta` yang memanggil handler.
6. Untuk baris tanpa koordinat valid, render teks `-`.
7. Sesuaikan nilai `colSpan` pada state loading/kosong agar cocok dengan total kolom baru.
8. Jalankan pemeriksaan lint pada file `src/app/components/DataKunjunganContent.tsx`.
9. Lakukan verifikasi manual UI:
10. Pastikan kolom `Peta` tampil pada tabel.
11. Pastikan baris berkoordinat menampilkan tombol dan membuka Google Maps ke titik yang sesuai.
12. Pastikan baris tanpa koordinat menampilkan `-` tanpa tombol.

## Risks / Catatan
- Penambahan 1 kolom dapat memperlebar tabel di layar kecil, sehingga horizontal scroll bisa lebih sering muncul.
- Nilai koordinat dari API bisa null/undefined; validasi render wajib ketat agar tidak membuat URL invalid.
- Pada beberapa webview/setting browser mobile, pembukaan tab baru bisa dibatasi; fallback UX tetap aman karena aksi hanya link eksternal.
