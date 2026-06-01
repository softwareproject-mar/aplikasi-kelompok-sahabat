# Plan: Unifikasi Pagination Beranda seperti Riwayat

## Context
- Semua modul data di beranda (Anggota, LO, AO, Kelompok, Ketua KS, Sekretaris KS, Penghasilan, Pengelola, Jumlah Keluarga, Transaksi, dan Kunjungan) saat ini memiliki pola pagination yang berbeda-beda.
- Komponen `RiwayatAktivitasContent` sudah memiliki UX pagination yang diinginkan: ada dropdown jumlah data per halaman (5/10/15/20), tampilan current page / total pages dengan warna brand, dan tombol prev/next yang jelas.
- Beberapa modul memakai pagination dari backend (parameter `page` dan `per_page` = 20), sebagian lagi memuat semua data lalu di-paginate lokal dengan `PAGE_SIZE = 20`, dan `DataKunjunganContent` belum punya pagination sama sekali.

## Goal
- Menyeragamkan **tampilan dan perilaku pagination** semua list data di beranda, supaya:
  - Ada dropdown untuk memilih jumlah data per halaman (5/10/15/20) seperti di Riwayat.
  - Tampilan prev/next dan indikator halaman konsisten dengan desain `RiwayatAktivitasContent`.
  - Perilaku logika (reset page saat filter/limit berubah, handling disabled state, dsb) konsisten.

## Detailed Specifications

### A. Pola UX dan Logika Pagination Standar (Referensi Riwayat)
- Komponen target untuk ditiru: `src/app/components/RiwayatAktivitasContent.tsx`.
- Elemen UX standar:
  - Dropdown jumlah item per halaman di sisi kiri bawah:
    - Label: `5`, `10`, `15`, `20`.
    - Teks kecil `/ halaman` di sebelah kanan dropdown.
  - Kontrol halaman di tengah:
    - Tombol prev (`ChevronLeft`) dan next (`ChevronRight`) dengan:
      - Disabled state abu-abu (`bg-[#f5f5f5] text-[#ccc] cursor-not-allowed`).
      - Active state biru gelap (`bg-[#1e4d7b] text-white`).
    - Indikator halaman: `<currentPage>/<totalPages>`:
      - `currentPage` warna `var(--brand-orange-500)`.
      - `totalPages` warna `#1e4d7b`.
- Pola state dan handler:
  - `const [currentPage, setCurrentPage] = useState(1);`
  - `const [itemsPerPage, setItemsPerPage] = useState(5);`
  - `const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;`
  - `const startIndex = (currentPage - 1) * itemsPerPage;`
  - `const paginatedItems = items.slice(startIndex, startIndex + itemsPerPage);`
  - `handleItemsPerPageChange(newLimit)`:
    - Update `itemsPerPage`.
    - Reset `currentPage` ke 1.
  - `handlePageChange(page)`:
    - Pastikan page di-clamp `1..totalPages`.
    - `setCurrentPage(page);`

### B. Strategi Backend vs Frontend Pagination
- Untuk modul yang **hari ini sudah ambil data via backend dengan `page` dan `per_page`**:
  - `MemberDataScreen`, `KelompokSahabatScreen` (tab Kelompok), `KetuaKSDataScreen`, `SekretarisKSDataScreen`, `DataPenghasilanScreen`, `DataPengelolaScreen`, `JlhKeluargaDataScreen`, `DataTrsScreen`.
- Untuk modul yang **mengambil semua data lalu di-paginate lokal**:
  - `AODataScreen`, `LODataScreen` (pakai `per_page: 100` lalu potong dengan `PAGE_SIZE = 20`).
- Untuk `DataKunjunganContent`:
  - Saat ini seluruh data dalam state lokal `data` (mock + create baru), tanpa pagination.

#### Keputusan:
- **Fase ini fokus merapikan UX pagination di frontend** dengan pola yang sama seperti Riwayat, tanpa mengubah kontrak backend.
- Implementasi:
  - Untuk modul backend-pagination:
    - **JANGAN** memindahkan pagination ke frontend penuh, tetap gunakan `page` sebagai sumber kebenaran.
    - Tambah state `itemsPerPage` yang akan diikat ke parameter `per_page` setiap kali load data.
    - `totalPages` tetap memakai `meta.last_page` dari backend.
    - Dropdown `itemsPerPage` akan memicu reload data dari backend dengan nilai `per_page` baru dan reset halaman ke 1.
  - Untuk modul yang sudah load semua data (`AODataScreen`, `LODataScreen`):
    - Tetap pakai pagination lokal, tapi:
      - Ganti `PAGE_SIZE` konstanta menjadi state `itemsPerPage`.
      - UI pagination diubah sesuai template Riwayat.
  - Untuk `DataKunjunganContent`:
    - Tambahkan state `currentPage`, `itemsPerPage` dan `totalPages` di atas `filtered`.
    - Terapkan slicing `paginatedData` yang dipakai di tabel.
    - Tambahkan blok pagination di bawah tabel dengan style Riwayat.

### C. File & Fungsi yang Akan Diubah

1. `src/app/components/MemberDataScreen.tsx`
   - Tambah state `itemsPerPage` dengan default 20 (atau 10/5 sesuai preferensi, tapi UI dropdown tetap 5/10/15/20).
   - Ubah efek fetch anggota:
     - Dari `per_page: 20` menjadi `per_page: itemsPerPage`.
     - Dependensi efek: `[currentPage, itemsPerPage]`.
   - Ganti blok pagination bawah:
     - Saat ini: simple `Sebelumnya / Halaman X / Berikutnya`.
     - Target: komponen UI mirip Riwayat:
       - Dropdown `itemsPerPage` + teks `/ halaman`.
       - Tombol prev/next kecil dengan styling dan handling disabled seperti Riwayat.
       - Indicator `currentPage / lastPage` (lastPage dari backend).

2. `src/app/components/KelompokSahabatScreen.tsx` (tab Kelompok)
   - Di bagian state:
     - Tambah `itemsPerPage` dan default (20).
   - Di efek `useEffect` load `kelSah`:
     - Ubah parameter `per_page: 20` menjadi `per_page: itemsPerPage`.
     - Tambahkan `itemsPerPage` di dependency array `[currentPage] -> [currentPage, itemsPerPage]`.
   - Ubah blok pagination di atas tombol Tambah (saat ini halaman info kecil di atas):
     - Samakan struktur dan styling dengan pagination Riwayat.
     - Pastikan letaknya masih logis (boleh tetap di bawah header tapi di atas tombol action).

3. `src/app/components/KetuaKSDataScreen.tsx`
   - Tambah state `itemsPerPage`.
   - Ubah `getKetuaKsList` call:
     - Dari `per_page: 20` menjadi `per_page: itemsPerPage`.
   - Ubah blok pagination bawah menjadi versi Riwayat (dropdown + prev/next + current/total).

4. `src/app/components/SekretarisKSDataScreen.tsx`
   - Sama persis dengan Ketua KS:
     - State `itemsPerPage`.
     - `getSekretarisKsList({ per_page: itemsPerPage })`.
     - Blok pagination UI diseragamkan.

5. `src/app/components/DataPenghasilanScreen.tsx`
   - Tambah state `itemsPerPage`.
   - Ubah `getDataPenghasilanList({ per_page: 20 })` -> `per_page: itemsPerPage`.
   - Ganti blok pagination simple menjadi style Riwayat.

6. `src/app/components/DataPengelolaScreen.tsx`
   - Tambah state `itemsPerPage`.
   - Ubah `getDataPengelolaList({ per_page: 20 })` -> `per_page: itemsPerPage`.
   - Ganti blok pagination simple menjadi style Riwayat.

7. `src/app/components/JlhKeluargaDataScreen.tsx`
   - Tambah state `itemsPerPage`.
   - Ubah `getJlhKeluargaList({ per_page: 20 })` -> `per_page: itemsPerPage`.
   - Ganti blok pagination simple menjadi style Riwayat.

8. `src/app/components/DataTrsScreen.tsx`
   - Tambah state `itemsPerPage`.
   - Ubah `getDataTrsList({ per_page: 20 })` -> `per_page: itemsPerPage`.
   - Ganti blok pagination simple menjadi style Riwayat.

9. `src/app/components/AODataScreen.tsx`
   - Ubah konstanta `PAGE_SIZE = 20` menjadi:
     - `const [itemsPerPage, setItemsPerPage] = useState(20);`
   - Hitung ulang:
     - `totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));`
     - `pageStartIndex = (currentPage - 1) * itemsPerPage;`
     - `pageEndIndex = pageStartIndex + itemsPerPage;`
   - Ubah blok pagination bawah:
     - Saat ini sudah ada info `Menampilkan X–Y dari Z data` + prev/next, tapi tanpa dropdown.
     - Tambah dropdown `itemsPerPage` di sisi kiri (atau atas) dan sesuaikan layout mendekati Riwayat:
       - Boleh tetap menampilkan teks `Menampilkan X–Y dari Z data` di samping atau di atas dropdown, selama struktur utama (dropdown + prev/next + label halaman) konsisten.

10. `src/app/components/LODataScreen.tsx`
    - Sama pola dengan AO:
      - Ganti `PAGE_SIZE` menjadi state `itemsPerPage`.
      - Hitung ulang `totalPages`, `pageStartIndex`, `pageEndIndex`, `paginatedLOData` dengan `itemsPerPage`.
    - Tambah blok pagination bawah (saat ini belum ada):
      - Menggunakan template Riwayat (dropdown + prev/next + halaman).

11. `src/app/components/DataKunjunganContent.tsx`
    - Tambah state:
      - `currentPage`, `itemsPerPage`.
    - Hitung:
      - `totalItems = filtered.length;`
      - `totalPages = Math.ceil(totalItems / itemsPerPage) || 1;`
      - `startIndex = (currentPage - 1) * itemsPerPage;`
      - `paginated = filtered.slice(startIndex, startIndex + itemsPerPage);`
    - Tabel:
      - Ubah mapping dari `filtered.map(...)` menjadi `paginated.map(...)`.
    - Tambah blok pagination di bawah tabel dengan style Riwayat.

### D. Perilaku Tambahan yang Diseragamkan
- Setiap kali:
  - Filter teks/search berubah → reset `currentPage` ke 1.
  - `itemsPerPage` berubah → reset `currentPage` ke 1 dan, untuk modul backend, trigger reload data.
- Disabled state:
  - Prev disabled saat `currentPage === 1`.
  - Next disabled saat `currentPage === totalPages` atau `totalPages === 0`.
- Naming:
  - Usahakan konsisten: `currentPage`, `itemsPerPage`, `totalPages`, `handleItemsPerPageChange`, `handlePageChange`.

## Implementation Checklist
1. Tambahkan state dan handler pagination standar (currentPage, itemsPerPage, totalPages, handleItemsPerPageChange, handlePageChange) ke `MemberDataScreen`, terhubung dengan backend (`per_page: itemsPerPage`) dan ganti blok pagination bawah menjadi layout seperti Riwayat.
2. Tambahkan `itemsPerPage` ke `KelompokSahabatScreen` (tab Kelompok), ubah panggilan `getKelSahList` memakai `per_page: itemsPerPage`, dan ganti blok pagination atas menjadi versi dropdown + prev/next + indikator halaman seperti Riwayat.
3. Sesuaikan `KetuaKSDataScreen` agar memakai `itemsPerPage` untuk parameter `per_page` di `getKetuaKsList`, dan ubah UI pagination bawah menjadi template Riwayat.
4. Sesuaikan `SekretarisKSDataScreen` agar memakai `itemsPerPage` untuk parameter `per_page` di `getSekretarisKsList`, dan ubah UI pagination bawah menjadi template Riwayat.
5. Sesuaikan `DataPenghasilanScreen` agar memakai `itemsPerPage` untuk `getDataPenghasilanList`, dan ganti pagination UI menjadi template Riwayat.
6. Sesuaikan `DataPengelolaScreen` agar memakai `itemsPerPage` untuk `getDataPengelolaList`, dan ganti pagination UI menjadi template Riwayat.
7. Sesuaikan `JlhKeluargaDataScreen` agar memakai `itemsPerPage` untuk `getJlhKeluargaList`, dan ganti pagination UI menjadi template Riwayat.
8. Sesuaikan `DataTrsScreen` agar memakai `itemsPerPage` untuk `getDataTrsList`, dan ganti pagination UI menjadi template Riwayat.
9. Refactor `AODataScreen` untuk mengganti konstanta `PAGE_SIZE` dengan state `itemsPerPage`, menghitung ulang `totalPages` berbasis `itemsPerPage`, dan menambahkan dropdown `itemsPerPage` + prev/next + indikator halaman dengan style seperti Riwayat (sambil mempertahankan teks "Menampilkan X–Y dari Z data" bila diinginkan).
10. Refactor `LODataScreen` untuk mengganti `PAGE_SIZE` dengan state `itemsPerPage`, menghitung `totalPages` berbasis `itemsPerPage`, dan menambahkan blok pagination bawah penuh (dropdown + prev/next + indikator halaman) seperti Riwayat.
11. Tambahkan state pagination (currentPage, itemsPerPage, totalPages) ke `DataKunjunganContent`, ubah tabel agar memakai `paginated` bukan `filtered` penuh, dan tambahkan blok pagination bawah yang match desain Riwayat.
12. Di semua modul di atas, pastikan perubahan filter/search selalu mereset `currentPage` ke 1, dan styling tombol prev/next + indikator halaman konsisten dengan warna dan ukuran dari `RiwayatAktivitasContent`.

## Risks / Catatan
- Perubahan ini menyentuh banyak modul sekaligus; perlu diuji manual untuk tiap layar agar tidak ada bug kecil (misalnya halaman di luar range setelah mengganti itemsPerPage).
- Untuk modul yang datanya besar, mengurangi `per_page` ke 5/10 bisa menambah jumlah request backend saat user menjelajah banyak halaman; sementara ini dianggap trade-off yang dapat diterima demi UX yang konsisten.
- `DataKunjunganContent` saat ini memakai data lokal + create ke backend; pagination lokal di sini tidak mempengaruhi backend, tapi perlu dijaga supaya penambahan data baru tidak membuat halaman aktif menjadi kosong (pertimbangkan reset ke halaman 1 setelah create jika dirasa perlu di fase eksekusi).
