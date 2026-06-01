# Plan: Data Anggota Backend Linkage dan Modal Overlay

## Context
- `MemberDataScreen` sudah mengambil list anggota dari backend (`getAnggotaList`) dan autocomplete `Nomor Anggota` dari Firebird (`searchFirebird`).
- Field sambungan form create/edit (`ID KS`, `ID LO`, `ID AO`, `ID KS Asal`) masih memakai data mock lokal, belum query backend.
- Aksi create/edit/delete di `MemberDataScreen` masih update state lokal (`setMembers`) dan belum persist ke backend.
- Overlay form create/edit memakai `absolute inset-0`, sehingga bottom navbar di dashboard tidak selalu berada di belakang overlay seperti perilaku modal `DataKunjunganContent`.
- Saat form anggota terbuka, background layar anggota masih bisa di-scroll ke bawah (scroll bleed), sehingga UX tidak terkunci seperti modul kunjungan.

## Goal
- Menjadikan sambungan field relasi di form anggota sepenuhnya backend-driven.
- Menjadikan CRUD anggota persist ke backend (create, update, delete), bukan hanya state lokal.
- Menyamakan perilaku overlay modal anggota agar bottom navbar berada di belakang form seperti modul kunjungan.
- Menghilangkan scroll bleed: saat form create/edit terbuka, konten background tidak bisa di-scroll.

## Detailed Specifications
- **File:** `src/app/components/MemberDataScreen.tsx`
  - Hapus pemakaian data mock untuk relasi:
    - `mockKetuaSearch`
    - `mockLOSearch`
    - `mockAOSearch`
    - `mockKSAsalSearch`
  - Tambah state autocomplete backend per field:
    - `idKSOptions`, `idKSLoading`, `idKSError`
    - `idLOOptions`, `idLOLoading`, `idLOError`
    - `idAOOptions`, `idAOLoading`, `idAOError`
    - `idKSAsalOptions`, `idKSAsalLoading`, `idKSAsalError`
  - Ganti source dropdown:
    - `ID KS` -> `getKelSahList({ search, per_page })` lalu pilih `ID_KEL`.
    - `ID LO` -> `getLoList({ search, per_page })` lalu pilih `idLO`.
    - `ID AO` -> `getAoList({ search, per_page })` lalu pilih `idAO`.
    - `ID KS Asal` -> `getKelSahList({ search, per_page })` lalu pilih `ID_KEL`.
  - Seragamkan trigger autocomplete relasi menjadi minimal 3 karakter, debounce 300ms, serta state dropdown:
    - tampilkan `Ketik minimal 3 karakter` saat query belum cukup,
    - tampilkan `Memuat...` saat request berjalan,
    - tampilkan `Tidak ada hasil.` saat kosong.
  - Ganti handler CRUD:
    - `handleAddMember` -> panggil `anggotaService.createAnggota`.
    - `handleEditMember` -> panggil `anggotaService.updateAnggota`.
    - `handleDeleteMember` -> panggil `anggotaService.deleteAnggota`.
  - Setelah create/edit/delete berhasil:
    - tutup dialog sesuai flow sekarang,
    - refresh list dari backend (refetch dengan page/per_page aktif),
    - pertahankan pola toast/dialog sukses yang sudah ada.
  - Ganti wrapper modal create/edit:
    - dari `absolute inset-0 ... z-50` menjadi `fixed inset-0 ... z-50`,
    - tambah `isFormOpen = showAddForm || showEditForm`,
    - pada root container screen set `overflow-y-hidden` saat `isFormOpen` true agar background tidak ikut scroll,
    - lock scroll pada area konten tabel (`overflow` container) ketika form terbuka agar tidak ada scroll vertikal residual.

- **File:** `src/services/anggotaService.ts`
  - Tambah kontrak payload dan method CRUD anggota:
    - `CreateAnggotaPayload`
    - `UpdateAnggotaPayload`
    - `createAnggota(payload)`
    - `updateAnggota(noAgt, payload)`
    - `deleteAnggota(noAgt)`
  - Mapping field payload mengikuti kontrak API anggota backend:
    - `NO_AGT`, `NAMA`, `ID_KS`, `ID_LO`, `ID_AO`, plus field tambahan yang memang disimpan backend bila tersedia.
  - Pastikan response create/update di-unwrapping konsisten (`unwrapApiResource` jika response resource envelope).

- **File:** `src/services/kelSahService.ts` (hanya jika diperlukan)
  - Verifikasi parameter `search` dan return shape sudah cukup untuk autocomplete `ID_KEL`.
  - Tidak ada perubahan bila shape saat ini sudah memenuhi kebutuhan dropdown.

- **File:** `src/services/dataLoService.ts` (hanya jika diperlukan)
  - Verifikasi `getLoList` mendukung `search` dan field `idLO` untuk pilihan dropdown.
  - Tidak ada perubahan bila shape saat ini sudah memenuhi kebutuhan dropdown.

- **File:** `src/services/dataAoService.ts` (hanya jika diperlukan)
  - Verifikasi `getAoList` mendukung `search` dan field `idAO` untuk pilihan dropdown.
  - Tidak ada perubahan bila shape saat ini sudah memenuhi kebutuhan dropdown.

## Implementation Checklist
1. Tambahkan method CRUD anggota di `src/services/anggotaService.ts` (`createAnggota`, `updateAnggota`, `deleteAnggota`) beserta tipe payload/response yang dipakai UI.
2. Refactor `MemberDataScreen` untuk menghapus data mock relasi (`mockKetuaSearch`, `mockLOSearch`, `mockAOSearch`, `mockKSAsalSearch`) dari alur autocomplete.
3. Tambahkan state dan lifecycle autocomplete backend untuk `ID KS` (sumber `getKelSahList`) dengan aturan minimal 3 karakter + debounce 300ms.
4. Tambahkan state dan lifecycle autocomplete backend untuk `ID LO` (sumber `getLoList`) dengan aturan minimal 3 karakter + debounce 300ms.
5. Tambahkan state dan lifecycle autocomplete backend untuk `ID AO` (sumber `getAoList`) dengan aturan minimal 3 karakter + debounce 300ms.
6. Tambahkan state dan lifecycle autocomplete backend untuk `ID KS Asal` (sumber `getKelSahList`) dengan aturan minimal 3 karakter + debounce 300ms.
7. Update UI dropdown ke pola feedback konsisten (`Ketik minimal 3 karakter` / `Memuat...` / `Tidak ada hasil.`) untuk semua field relasi.
8. Ganti `handleAddMember` agar menyimpan ke backend lewat `anggotaService.createAnggota` lalu refresh list dari backend.
9. Ganti `handleEditMember` agar update ke backend lewat `anggotaService.updateAnggota` lalu refresh list dari backend.
10. Ganti `handleDeleteMember` agar delete ke backend lewat `anggotaService.deleteAnggota` lalu refresh list dari backend.
11. Refactor overlay modal create/edit di `MemberDataScreen` menjadi `fixed inset-0` dan tambahkan lock scroll background saat form terbuka.
12. Tambahkan lock scroll pada wrapper konten tabel/list agar saat form terbuka tidak bisa scroll ke bawah sama sekali (scroll bleed prevention).
13. Jalankan pengecekan kualitas: lint file terkait dan build frontend untuk memastikan tidak ada error regresi.
14. Lakukan verifikasi manual: buka form anggota, cek autocomplete semua relasi pakai backend, lalu pastikan navbar berada di belakang modal dan background tidak bisa di-scroll saat form terbuka.

## Risks / Catatan
- Kontrak field create/update anggota di backend harus dipastikan sinkron; jika ada field yang tidak didukung backend, request bisa gagal validasi.
- Perubahan dari local state CRUD ke backend dapat mengubah flow dialog sukses bila response lambat; perlu handling loading/error yang jelas.
- Autocomplete multi-field meningkatkan jumlah request; debounce wajib dipertahankan agar tidak membebani backend.
- Perubahan overlay ke `fixed` harus dites di layar kecil agar tidak mengganggu interaksi form panjang.
