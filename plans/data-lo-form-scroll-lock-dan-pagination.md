# Plan: Data LO Form Scroll Lock dan Penyelarasan Pagination

## Context
- Pada layar `Data LO`, modal form tambah/ubah menggunakan wrapper `absolute inset-0` di dalam container utama yang memiliki `overflow-y-auto`.
- Efek di mobile: saat form terbuka dan user scroll ke bawah, background list masih ikut bergerak dan posisi modal terasa "tidak fixed" terhadap viewport.
- User meminta perilaku modal yang "mentok" (scroll hanya di isi form modal, bukan di layar belakang) dan pagination `Data LO` disamakan dengan pola `Data AO`.
- Berdasarkan implementasi saat ini, `Data LO` sudah memiliki logika pagination dasar (page/perPage/next-prev), namun belum menampilkan informasi ringkas jumlah data seperti di `Data AO` dan visibility kontrol pagination berbeda.

## Goal
- Saat modal form `Data LO` terbuka, background screen terkunci (tidak bisa di-scroll), dan area scroll hanya pada body form.
- Pagination `Data LO` konsisten dengan UI/UX `Data AO` (informasi "Menampilkan x-y dari n data", kontrol page-size, dan tombol prev/next dengan state disabled yang konsisten).
- Tidak mengubah alur integrasi backend `Data LO` (GET/POST/PUT/DELETE tetap lewat service yang sama).

## Detailed Specifications
- File utama: `src/app/components/LODataScreen.tsx`

- Perubahan A - Scroll lock ketika form modal terbuka:
  - Tambahkan computed state boolean:
    - `const isFormOpen = showAddForm || showEditForm;`
  - Pada wrapper root screen (`<div className="flex-1 overflow-y-auto ...">`):
    - Ubah class agar `overflow-y` menjadi kondisional:
      - Saat `isFormOpen === true`: gunakan `overflow-y-hidden`
      - Saat `isFormOpen === false`: tetap `overflow-y-auto`
  - Pada wrapper modal dari `renderForm`:
    - Ubah posisi dari `absolute inset-0` menjadi `fixed inset-0` agar modal menempel viewport, bukan menempel kontainer yang bisa scroll.
  - Pertahankan `max-h-[85vh]` + `flex-1 overflow-y-auto` di body modal agar isi form tetap bisa discroll internal saat konten panjang.

- Perubahan B - Penyelarasan blok pagination `Data LO` mengikuti `Data AO`:
  - Gunakan container pagination yang selalu tampil di bawah table (bukan hanya saat `totalPages > 1`), seperti di `Data AO`.
  - Tambahkan informasi ringkasan data:
    - Jika `totalItems > 0` tampilkan:
      - "Menampilkan {pageStartIndex + 1}-{Math.min(totalItems, pageEndIndex)} dari {totalItems} data"
    - Jika kosong:
      - "Tidak ada data"
  - Pertahankan kontrol:
    - selector `itemsPerPage` (5/10/15/20)
    - tombol prev/next
    - indikator page `current / total`
  - Samakan className visual dengan blok di `AODataScreen` untuk konsistensi tampilan.
  - Gunakan nilai aman untuk tampilan page:
    - indikator current: `Math.min(currentPage, totalPages)`
    - disable next: `currentPage >= totalPages`
    - disable prev: `currentPage === 1`

- Perubahan C - Validasi perilaku setelah perubahan:
  - Pastikan membuka/menutup modal tidak merusak state existing:
    - `resetForm()`, `setSelectedLO(null)`, `setError(null)` tetap berjalan seperti sekarang.
  - Pastikan filter/search + pagination tetap sinkron:
    - `setCurrentPage(1)` saat search berubah tetap dipertahankan.

## Implementation Checklist
1. Buka file `src/app/components/LODataScreen.tsx`.
2. Tambahkan computed state `isFormOpen` berdasarkan `showAddForm || showEditForm`.
3. Ubah class wrapper root screen agar `overflow-y` kondisional (`overflow-y-hidden` saat modal terbuka, `overflow-y-auto` saat modal tertutup).
4. Ubah wrapper modal di fungsi `renderForm` dari `absolute inset-0` menjadi `fixed inset-0`.
5. Verifikasi body modal tetap `overflow-y-auto` dan `max-h` tidak berubah agar form tetap bisa scroll internal.
6. Cari blok pagination di bawah table pada `LODataScreen`.
7. Ganti struktur blok pagination `LO` agar mengikuti pola `AO` (tambahkan teks "Menampilkan x-y dari n data" dan pertahankan kontrol page-size + prev/next).
8. Pastikan blok pagination ditampilkan konsisten (tidak hilang karena syarat `totalPages > 1`), dengan state tombol prev/next tetap benar.
9. Simpan file dan jalankan build frontend untuk memastikan tidak ada error TypeScript.
10. Uji manual di mobile:
    - buka form tambah/ubah LO,
    - scroll ke bawah saat modal terbuka (background harus terkunci),
    - scroll isi form modal (harus tetap bisa),
    - cek pagination (info jumlah data, page-size, prev/next) berfungsi seperti `Data AO`.

## Risks / Catatan
- Perubahan `fixed inset-0` bisa memengaruhi layering jika ada elemen lain ber-z-index tinggi; mitigasi dengan mempertahankan `z-50` seperti sekarang.
- Menampilkan blok pagination saat data kosong perlu teks fallback yang jelas agar tidak membingungkan.
- Jika ada safe-area issue di perangkat tertentu, perlu penyesuaian padding modal wrapper setelah uji device nyata.
