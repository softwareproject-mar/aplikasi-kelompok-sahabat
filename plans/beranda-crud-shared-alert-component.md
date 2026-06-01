# Plan: Shared Alert Component untuk 10 Modul CRUD Beranda

## Context
- Modul CRUD di beranda saat ini belum seragam dalam feedback aksi `create`, `update`, dan `delete`.
- Sebagian modul sudah memakai `AlertDialog` dengan style branded, tetapi masih ada modul yang memakai `confirm()`/`alert()` native browser.
- Ada duplikasi JSX dialog (ikon, warna, ukuran, tombol, copy) di beberapa screen sehingga rawan inkonsistensi style.
- Target scope adalah modul beranda yang punya CRUD (10 modul), tidak termasuk `Data Transaksi`.

## Goal
- Menyediakan satu komponen reusable untuk dialog konfirmasi/sukses CRUD dengan style yang sama di seluruh modul beranda.
- Menghapus ketergantungan pada `confirm()` dan `alert()` native di modul CRUD beranda.
- Menstandarkan alur UX: konfirmasi sebelum aksi kritikal + feedback sukses yang konsisten setelah aksi berhasil.

## Detailed Specifications
- Tambah komponen shared untuk dialog CRUD:
  - File: `src/app/components/shared/CrudActionDialog.tsx`
  - Komponen utama:
    - `CrudActionDialog` (reusable wrapper berbasis `AlertDialog`).
  - Props minimum:
    - `open: boolean`
    - `onOpenChange: (open: boolean) => void`
    - `variant: "create-confirm" | "update-confirm" | "delete-confirm" | "success"`
    - `title: string`
    - `description: React.ReactNode`
    - `confirmLabel?: string`
    - `cancelLabel?: string`
    - `onConfirm?: () => void | Promise<void>`
    - `onCancel?: () => void`
    - `loading?: boolean`
  - Spesifikasi UI:
    - Gunakan primitive dari `src/app/components/ui/alert-dialog.tsx`.
    - Terapkan style yang menyamai pattern existing (container rounded, ikon bulat gradien, title center warna brand, footer tombol konsisten).
    - Warna/ikon mengikuti `variant`:
      - `create-confirm`: tone primary/green.
      - `update-confirm`: tone blue.
      - `delete-confirm`: tone red (aksi destructive).
      - `success`: tone green dengan satu tombol `OK`.
    - Tombol confirm dapat disabled saat `loading`.

- Buat util konfigurasi visual dialog agar tidak hardcode berulang:
  - File: `src/app/components/shared/crudDialogPresets.ts`
  - Isi:
    - mapping `variant -> icon, iconContainerClass, confirmButtonClass, default labels`.
  - Tujuan:
    - menjaga style centralised dan mudah disesuaikan global.

- Terapkan komponen shared ke seluruh modul CRUD beranda (scope 10 modul):
  - File target:
    - `src/app/components/MemberDataScreen.tsx`
    - `src/app/components/LODataScreen.tsx`
    - `src/app/components/AODataScreen.tsx`
    - `src/app/components/KelompokSahabatScreen.tsx`
    - `src/app/components/KetuaKSDataScreen.tsx`
    - `src/app/components/SekretarisKSDataScreen.tsx`
    - `src/app/components/DataPenghasilanScreen.tsx`
    - `src/app/components/DataPengelolaScreen.tsx`
    - `src/app/components/JlhKeluargaDataScreen.tsx`
    - `src/app/components/DataKunjunganContent.tsx`
  - Perubahan umum per file:
    - Ganti pemakaian `confirm()` untuk delete dengan `CrudActionDialog` variant `delete-confirm`.
    - Ganti pemakaian `alert()` yang dipakai sebagai feedback aksi CRUD dengan dialog variant yang sesuai.
    - Reuse komponen yang sama untuk konfirmasi `create`/`update` jika modul sudah punya flow konfirmasi.
    - Reuse komponen yang sama untuk dialog sukses (`success`) setelah aksi berhasil.
    - Pertahankan state/handler domain existing (API call, refresh list, reset form), hanya mengganti layer presentasi dialog.

- Standarisasi perilaku UX lintas modul:
  - `create`: tampil dialog konfirmasi sebelum submit, lalu dialog sukses setelah API sukses.
  - `update`: tampil dialog konfirmasi sebelum submit, lalu dialog sukses setelah API sukses.
  - `delete`: tampil dialog konfirmasi destructive sebelum delete, lalu dialog sukses setelah delete berhasil.
  - Error submit/API tetap ditampilkan melalui mekanisme existing per modul (error banner/toast) tanpa mengubah contract service.

- Pembersihan import:
  - Hapus `confirm`/`alert` usage, serta import lama `AlertDialog*` di screen yang sudah full pindah ke komponen shared.
  - Tambah import `CrudActionDialog` pada modul yang diubah.

## Implementation Checklist
1. Buat file `src/app/components/shared/CrudActionDialog.tsx` berisi komponen reusable dialog CRUD berbasis `AlertDialog`.
2. Buat file `src/app/components/shared/crudDialogPresets.ts` untuk preset icon, warna, label, dan style button per `variant`.
3. Refactor `src/app/components/MemberDataScreen.tsx` agar seluruh dialog create/update/delete/success memakai `CrudActionDialog`.
4. Refactor `src/app/components/LODataScreen.tsx` agar seluruh dialog create/update/delete/success memakai `CrudActionDialog`.
5. Refactor `src/app/components/AODataScreen.tsx` agar seluruh dialog create/update/delete/success memakai `CrudActionDialog`.
6. Refactor `src/app/components/KelompokSahabatScreen.tsx` agar seluruh dialog create/update/delete/success memakai `CrudActionDialog`.
7. Refactor `src/app/components/KetuaKSDataScreen.tsx` dengan mengganti `confirm()` delete dan menambah dialog sukses standar via `CrudActionDialog`.
8. Refactor `src/app/components/SekretarisKSDataScreen.tsx` dengan mengganti `confirm()` delete dan dialog terkait aksi CRUD ke `CrudActionDialog`.
9. Refactor `src/app/components/DataPenghasilanScreen.tsx` dengan mengganti `confirm()` delete dan menambahkan dialog konfirmasi + sukses create/update/delete via `CrudActionDialog`.
10. Refactor `src/app/components/DataPengelolaScreen.tsx` dengan mengganti `confirm()`/`alert()` terkait CRUD menjadi `CrudActionDialog`.
11. Refactor `src/app/components/JlhKeluargaDataScreen.tsx` dengan mengganti `confirm()` delete dan menambahkan alur dialog konsisten untuk create/update/delete.
12. Refactor `src/app/components/DataKunjunganContent.tsx` agar feedback create/update/delete menggunakan `CrudActionDialog` (mengganti feedback non-dialog untuk aksi CRUD).
13. Pastikan `DataTrsScreen` tidak disentuh karena out-of-scope (bukan modul CRUD).
14. Jalankan verifikasi manual alur tiap modul: create confirm -> success, update confirm -> success, delete confirm -> success, serta cancel behavior tidak mengeksekusi API.
15. Jalankan pengecekan linter untuk file yang diubah dan rapikan issue baru yang muncul akibat refactor.

## Risks / Catatan
- Risiko mismatch perilaku antar modul karena state dialog saat ini tidak seragam; mitigasi: pertahankan handler bisnis existing, ubah hanya UI dialog.
- Risiko regresi pada flow async (loading/disable tombol confirm); mitigasi: props `loading` harus diterapkan konsisten di tombol aksi.
- Risiko copywriting tidak seragam jika teks hardcoded per file; mitigasi: tetapkan pola kalimat standar per action dan parameterkan hanya nama entitas/data.
- Trade-off yang diambil: pendekatan komponen shared berbasis props dipilih agar modular dan minim perubahan arsitektur global (tanpa provider imperatif).
