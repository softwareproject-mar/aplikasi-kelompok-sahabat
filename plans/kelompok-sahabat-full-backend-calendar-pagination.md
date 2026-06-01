# Plan: Kelompok Sahabat Full Backend + Kalender + Pagination Konsisten

## Context
- Layar `KelompokSahabatScreen` saat ini masih campuran backend dan local state:
  - `GET` list sudah dari backend via `kelSahService.getKelSahList`.
  - `Create/Edit/Delete` masih manipulasi `setKelompokData(...)` lokal (belum API).
  - Opsi autocomplete untuk Ketua/Sekretaris/LO/AO/Pengelola masih mock array (`mockKetuaOptions`, `mockSekretarisOptions`, dst).
- Field tanggal di form Kelompok Sahabat masih memakai `<input type="date">`, belum konsisten dengan style modul `Data LO` yang memakai `AppDatePicker`.
- Pagination Kelompok Sahabat ada, tetapi UI/penempatan belum konsisten dengan pola `AO/LO` (ringkasan “Menampilkan x-y dari n data”, posisi di bawah table, dsb).
- Ada mismatch nama field frontend vs backend untuk resource `kel-sah`:
  - Backend memakai `ID_KETUA` dan `ID_PENGELOLA` (lihat `KelSahResource`, `StoreKelSahRequest`, `KelSah` model).
  - Frontend saat ini memetakan `ID_KET` dan `ID_PGL` di `KelompokSahabatScreen` (tidak sesuai resource backend).

## Goal
- Modul `Kelompok Sahabat` menjadi full backend:
  - List, create, update, delete semuanya API-driven.
  - Autocomplete source tidak lagi dummy hardcoded.
- Field tanggal menggunakan komponen `AppDatePicker` agar style sama dengan `Data LO`.
- Pagination `Kelompok Sahabat` konsisten secara UI/UX dengan `AO/LO`.

## Detailed Specifications

### 1) Perluas frontend service `kelSahService`
- File: `src/services/kelSahService.ts`
- Perubahan:
  - Tambah type item ter-normalisasi untuk UI:
    - `KelSahItem` (`idKelompok`, `namaKelompok`, `idKetua`, `idSekretaris`, `idLO`, `idAO`, `alamat`, `status`, `tanggalStatus`, `idPengelola`, `id`).
  - Tambah helper mapper DTO <-> item:
    - map dari backend field:
      - `ID_KETUA` -> `idKetua`
      - `ID_PENGELOLA` -> `idPengelola`
      - field lain sesuai (`ID_SEK`, `ID_LO`, `ID_AO`, `NAMA_KEL`, `ALAMAT`, `STAT`, `TGL_STAT`).
  - Tambah API methods:
    - `createKelSah(payload)`
    - `updateKelSah(idKelompok, payload)`
    - `deleteKelSah(idKelompok)`
    - pertahankan `getKelSahList(...)`, tapi return hasil yang sudah dimap (`items + meta`) agar seragam dengan service lain.
  - Payload create/update harus kirim key backend yang benar:
    - `ID_KETUA`, `ID_SEK`, `ID_LO`, `ID_AO`, `NAMA_KEL`, `ALAMAT`, `STAT`, `TGL_STAT`, `ID_PENGELOLA`.
  - Gunakan `unwrapApiResource` untuk response single resource.

### 2) Ganti seluruh operasi local CRUD di `KelompokSahabatScreen` ke backend
- File: `src/app/components/KelompokSahabatScreen.tsx`
- Perubahan:
  - Hapus ketergantungan generate ID lokal (`generateNewIDKelompok`) untuk create.
  - `handleAddKelompok`:
    - panggil `kelSahService.createKelSah(...)`
    - setelah sukses, panggil reload list backend (bukan `setKelompokData([...])` manual).
  - `handleEditKelompok`:
    - panggil `kelSahService.updateKelSah(editingKelompok.idKelompok, payload)`
    - reload list backend.
  - `handleDeleteKelompok`:
    - panggil `kelSahService.deleteKelSah(kelompokToDelete.idKelompok)`
    - reload list backend.
  - Tampilkan error API (pakai pattern `formatApiErrorMessage`) bila create/edit/delete gagal.

### 3) Sinkronkan mapping field backend yang saat ini mismatch
- File: `src/app/components/KelompokSahabatScreen.tsx`
- Perubahan mapping hasil GET:
  - Ubah akses `r.ID_KET` -> `r.ID_KETUA`.
  - Ubah akses `r.ID_PGL` -> `r.ID_PENGELOLA`.
  - Field lain tetap sesuai resource.
- Tujuan: data ketua/pengelola tidak kosong karena key salah.

### 4) Hilangkan data dummy autocomplete dan pakai data backend
- File: `src/app/components/KelompokSahabatScreen.tsx`
- Perubahan:
  - Hapus penggunaan `mockKetuaOptions`, `mockSekretarisOptions`, `mockLOOptions`, `mockAOOptions`, `mockPengelolaOptions`.
  - Tambah state options backend per field:
    - ketua options dari `getKetuaKsList`
    - sekretaris options dari `getSekretarisKsList`
    - LO options dari `getLoList`
    - AO options dari `getAoList`
    - Pengelola options dari `getDataPengelolaList`
  - Implementasi fetch options:
    - load saat input fokus/ketik (debounce ringan opsional) dengan `per_page` kecil (mis. 10-20).
    - fallback empty state “Tidak ada hasil”.
  - Mapping label option:
    - tampilkan ID + nama (jika ada), konsisten dengan modul lain.

### 5) Samakan style kalender dengan Data LO
- File: `src/app/components/KelompokSahabatScreen.tsx`
- Perubahan:
  - Ganti blok `input type="date"` pada field `Tanggal Status` menjadi `AppDatePicker`.
  - Gunakan pola binding yang sama dengan `LODataScreen`:
    - `value={formData.tanggalStatus || null}`
    - `onChange={(v) => setFormData(prev => ({ ...prev, tanggalStatus: v ?? "" }))}`

### 6) Samakan pagination style dengan AO/LO
- File: `src/app/components/KelompokSahabatScreen.tsx`
- Perubahan:
  - Pindahkan/rapikan blok pagination agar tampil di bawah table (bukan terpisah di atas konten).
  - Tambahkan ringkasan:
    - “Menampilkan x-y dari n data”
  - Pertahankan kontrol:
    - selector `itemsPerPage` (5/10/15/20)
    - prev/next + indikator current/last.
  - Gunakan class/style visual yang sama dengan blok pagination `AODataScreen/LODataScreen`.
  - Perhitungan index tampilan harus berbasis page server:
    - row number = `((currentPage - 1) * itemsPerPage) + index + 1`.

### 7) Pastikan mode `standaloneContentTab` tetap aman
- File: `src/app/components/KelompokSahabatScreen.tsx`
- Perubahan:
  - Pagination/action/search/CRUD hanya berlaku saat `effectiveContentTab === "kelompok"`.
  - Tab `riwayat` dan `kunjungan` tidak terdampak.

## Implementation Checklist
1. Update `src/services/kelSahService.ts` dengan model item UI, mapper DTO, dan methods `createKelSah`, `updateKelSah`, `deleteKelSah`.
2. Pastikan payload API `kel-sah` memakai key backend yang benar (`ID_KETUA`, `ID_PENGELOLA`, dst).
3. Ubah return `getKelSahList` agar siap dipakai langsung sebagai list UI + meta.
4. Refactor `KelompokSahabatScreen` untuk mapping field backend yang benar (`ID_KETUA`/`ID_PENGELOLA`).
5. Refactor `handleAddKelompok` dari local insert ke `createKelSah` + refresh list backend.
6. Refactor `handleEditKelompok` dari local map update ke `updateKelSah` + refresh list backend.
7. Refactor `handleDeleteKelompok` dari local filter ke `deleteKelSah` + refresh list backend.
8. Tambah error handling submit (create/edit/delete) menggunakan pesan API yang user-friendly.
9. Ganti sumber autocomplete Ketua/Sekretaris/LO/AO/Pengelola dari mock arrays ke data backend service masing-masing.
10. Tambahkan state loading options dan empty state pada dropdown autocomplete agar UX tetap jelas.
11. Ganti field tanggal `input type="date"` ke `AppDatePicker` dengan binding nilai setara `LODataScreen`.
12. Ubah/rapikan blok pagination Kelompok Sahabat agar gaya dan informasi sama seperti AO/LO.
13. Pastikan nomor urut row table menggunakan offset halaman server.
14. Verifikasi `standaloneContentTab` (`riwayat`/`kunjungan`) tidak regress.
15. Jalankan build frontend dan uji manual:
    - list/search/pagination
    - create/edit/delete backend
    - autocomplete backend
    - style kalender.

## Risks / Catatan
- Endpoint pendukung autocomplete bisa punya filtering berbeda; perlu penyesuaian parameter `search` antar service.
- Perubahan besar di satu screen (`KelompokSahabatScreen`) berisiko regress UX jika tidak diuji di mobile device nyata.
- Jika backend `kel-sah` memiliki validasi ketat untuk foreign key/id format, payload dari autocomplete wajib konsisten (ID asli, bukan label).
