# Plan: Anggota Export Hybrid (Backend + Mobile Safe)

## Context
- Export PDF/Excel client-side pada modul `Anggota` menyebabkan force close di app ter-install.
- Jalur client-side sekarang bergantung pada plugin native share/filesystem, namun runtime crash masih terjadi pada device.
- Backend Laravel saat ini belum memiliki endpoint export khusus `Anggota`.
- Sebelumnya ada dependency template Excel di frontend yang sempat tidak tersedia dan menambah potensi error.

## Goal
- Export `Anggota` stabil di mobile (Android/iOS) tanpa crash.
- Tetap ada fallback aman di web.
- Template export konsisten dan mudah dimaintain (tidak bergantung file template yang rawan mismatch).

## Detailed Specifications
- **Backend-first export untuk mobile**
  - Tambah endpoint backend:
    - `GET /api/anggota/export/excel`
    - `GET /api/anggota/export/pdf`
  - Endpoint menerima filter yang sama dengan list `Anggota` (search/pagination context bila perlu).
  - Backend mengembalikan file langsung (`Content-Disposition: attachment`) atau signed URL temporer.

- **Template strategy (jawaban utama pertanyaan template)**
  - **Rekomendasi utama:** template dibentuk di backend via code (header style, column width, title row), bukan file `.xlsx` statis.
  - Untuk PDF gunakan template layout berbasis Blade view (HTML -> PDF engine) agar format konsisten.
  - Untuk Excel gunakan exporter class dengan style programatik (mis. PhpSpreadsheet/Laravel Excel concern).
  - Keuntungan:
    - tidak ada dependency file template yang hilang di frontend,
    - lebih mudah sinkron dengan field `Anggota` terbaru,
    - versi mobile/web mendapat format yang sama.

- **Frontend mobile flow**
  - Tombol export di `MemberDataScreen` memanggil endpoint backend export (bukan generate lokal).
  - Response file disimpan sementara via native filesystem lalu dibuka/share.
  - Hilangkan jalur client-side generator untuk mobile pada modul `Anggota`.

- **Frontend web fallback**
  - Web tetap bisa menggunakan endpoint backend yang sama (download langsung via browser).
  - Opsi fallback ke client-side export bisa dipertahankan hanya jika backend gagal (optional).

- **Keamanan & performa**
  - Endpoint export wajib auth + role check sesuai policy modul `Anggota`.
  - Batasi payload export (contoh max rows atau wajib filter) untuk mencegah memory spike.
  - Tambahkan timeout/message yang jelas jika data sangat besar.

## Implementation Checklist
1. Definisikan format final kolom export `Anggota` (urutan, label header, format tanggal).
2. Tambahkan route backend `GET /api/anggota/export/excel`.
3. Tambahkan route backend `GET /api/anggota/export/pdf`.
4. Tambahkan controller method export Excel khusus `Anggota`.
5. Tambahkan controller method export PDF khusus `Anggota`.
6. Tambahkan service/query builder reuse dari list `Anggota` agar filter export konsisten dengan tabel.
7. Implement auth + authorization check di endpoint export `Anggota`.
8. Implement Excel exporter berbasis template programatik (tanpa file `.xlsx` statis).
9. Implement PDF template via Blade khusus `Anggota`.
10. Pastikan response headers file download benar (`content-type`, `content-disposition`, filename).
11. Tambahkan validasi parameter filter export di backend.
12. Tambahkan guard limit jumlah data export di backend (untuk stabilitas memory).
13. Tambahkan logging minimal saat export gagal (untuk troubleshooting).
14. Ubah `MemberDataScreen` agar tombol PDF memanggil endpoint backend export.
15. Ubah `MemberDataScreen` agar tombol Excel memanggil endpoint backend export.
16. Pada mobile, simpan file response ke cache/documents lalu trigger share/open flow.
17. Pada web, trigger browser download dari endpoint backend.
18. Tampilkan feedback loading/success/error yang jelas di UI export `Anggota`.
19. Uji export `Anggota` Android device untuk PDF.
20. Uji export `Anggota` Android device untuk Excel.
21. Uji export `Anggota` iOS device untuk PDF.
22. Uji export `Anggota` iOS device untuk Excel.
23. Uji export `Anggota` di web browser (PDF dan Excel).
24. Verifikasi hasil format file sesuai template final (kolom, style header, tanggal, encoding).

## Risks / Catatan
- PDF engine dan Excel library dapat menambah beban server jika dataset besar; perlu limit dan/atau queue bila nanti skala naik.
- Jika endpoint export dibuka tanpa filter dan data besar, latency bisa tinggi; sebaiknya ada batas default.
- Perubahan ini akan jadi baseline untuk modul lain; karena itu format template `Anggota` perlu disepakati dahulu.
