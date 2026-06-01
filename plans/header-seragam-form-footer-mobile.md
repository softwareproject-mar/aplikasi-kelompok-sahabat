# Plan: Header brand seragam (layar + form + footer) — aplikasi mobile saja

## Context

- Di aplikasi **Kelompok Sahabat Obor Mas** (Capacitor/React), **header layar utama** (`min-h-[8rem]`, safe area, `flex items-center`) sudah diseragamkan antar modul.
- **Header form** (modal/overlay: judul + tombol tutup) masih memakai pola `bg-brand-header px-5 py-3.5 flex items-center justify-between` — tinggi efektif mengikuti konten, sehingga **letak vertikal** judul/tutup bisa terasa beda dibanding bar judul `h-14` di header utama.
- **Footer strip** (`bg-brand-header px-6 py-3`) di Register / alur password / sukses reset memakai padding saja tanpa **`min-height` + flex center** eksplisit; teks copyright bisa sedikit beda secara vertikal antar layar.
- **Web Admin tidak disentuh** (scope eksplisit user).

## Goal

1. **Satu sumber kebenaran** untuk tiga pola UI: header layar penuh, header bar form, footer strip — lewat class CSS di `src/styles/theme.css` (boleh `@apply` Tailwind) agar class tidak drift antar file.
2. **Letak vertikal seragam:** judul + kontrol di form header berada di tengah bar dengan **tinggi minimum tetap**; footer **terpusat vertikal** dalam strip dengan tinggi minimum konsisten.
3. Hanya menyentuh file di proyek mobile **`Kelompok Sahabat Obor Mas\Kelompok Sahabat Obor Mas`**.

## Detailed Specifications

### File baru / diubah

| Path | Perubahan |
|------|-----------|
| `src/styles/theme.css` | Tambah **3 class** setelah blok `.bg-brand-card` (sekitar setelah baris 58): |
| | **(1) `.app-brand-screen-header`** — menggabungkan: `bg-brand-header flex-shrink-0 shadow-md relative overflow-hidden pt-[env(safe-area-inset-top,0px)] pb-3 min-h-[8rem] flex items-center` |
| | **(2) `.app-brand-form-header`** — menggabungkan: `bg-brand-header flex-shrink-0 flex items-center justify-between px-5 min-h-14` (setara tinggi bar judul `h-14`; opsi tambahan `py-2` hanya jika diperlukan agar tidak memotong konten — pilih **salah satu**: `min-h-14` saja **atau** `min-h-14 py-2` jika visual uji di device kurang napas) |
| | **(3) `.app-brand-footer-strip`** — menggabungkan: `bg-brand-header relative overflow-hidden flex flex-shrink-0 items-center justify-center px-6 min-h-12` + tetap memungkinkan dekorasi `absolute` anak (gunakan `relative` pada wrapper) |
| | Gunakan `@apply` sesuai konfigurasi Tailwind proyek; jika `@apply` dengan `env()` ditolak build, fallback PLAN: **pertahankan** `pt-[env(safe-area-inset-top,0px)]` inline di TSX hanya untuk screen header, dan `.app-brand-screen-header` berisi sisanya tanpa env. |
| Semua file di checklist TSX di bawah | Ganti `className` string panjang yang duplikat dengan class baru + pertahankan **anak** dekorasi (lingkaran), **z-index**, dan `w-full` pada inner row jika ada |

### Screen header — file yang mengganti wrapper luar

Ganti div pembungkus yang sekarang setara  
`bg-brand-header flex-shrink-0 shadow-md relative overflow-hidden pt-[env(safe-area-inset-top,0px)] pb-3 min-h-[8rem] flex items-center`  
menjadi:  
`app-brand-screen-header` (+ tetap `relative overflow-hidden` jika tidak termasuk dalam util — pastikan util memuat `relative overflow-hidden` persis seperti sekarang).

**Daftar file:**

- `src/app/components/LoginScreen.tsx`
- `src/app/components/LoginFormScreen.tsx`
- `src/app/components/MainDashboard.tsx`
- `src/app/components/RegisterScreen.tsx` (hanya blok **atas**, bukan footer)
- `src/app/components/ProfileScreen.tsx`
- `src/app/components/ResetPasswordScreen.tsx`
- `src/app/components/ForgotPasswordScreen.tsx`
- `src/app/components/CreateNewPasswordScreen.tsx`
- `src/app/components/PasswordResetSuccessScreen.tsx` (strip atas dekoratif: util sama atau subclass tanpa `flex items-center` jika tidak ada konten — **spesifikasi**: gunakan `app-brand-screen-header` tanpa konten anak selain dekorasi; jika util memaksa `flex items-center` tanpa anak konten, tetap **aman**)
- `src/app/components/MemberDataScreen.tsx`
- `src/app/components/LODataScreen.tsx`
- `src/app/components/AODataScreen.tsx`
- `src/app/components/KelompokSahabatScreen.tsx` (outer: saat ini `shadow-lg` — **spesifikasi**: pilih `shadow-lg` vs `shadow-md` — samakan ke **`shadow-md`** seperti layar lain **atau** tambah modifier util kedua hanya untuk file ini; rekomendasi plan: **sertakan `shadow-lg` di util optional** atau string tambahan `shadow-lg` di className setelah util untuk Kelompok Sahabat saja agar tidak mengubah look)
- `src/app/components/KetuaKSDataScreen.tsx`
- `src/app/components/SekretarisKSDataScreen.tsx`
- `src/app/components/DataPenghasilanScreen.tsx`
- `src/app/components/DataPengelolaScreen.tsx`
- `src/app/components/JlhKeluargaDataScreen.tsx`
- `src/app/components/DataTrsScreen.tsx`

### Form header (modal toolbar)

Ganti  
`className="bg-brand-header px-5 py-3.5 flex items-center justify-between flex-shrink-0"`  
menjadi:  
`className="app-brand-form-header"`  
(pastikan tidak menghapus `relative`/`z-10` jika ada pada div yang sama — jika tidak ada di div tersebut, tidak menambah)

**Daftar file & lokasi (satu div per temuan grep):**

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

### Footer strip

Ganti wrapper footer  
`bg-brand-header px-6 py-3 flex-shrink-0 relative overflow-hidden`  
(atau varian Register tanpa `flex-shrink-0`)  
menjadi **`app-brand-footer-strip`** + pertahankan konten dekoratif absolute dan `relative z-10` pada teks.

**Daftar file:**

- `src/app/components/RegisterScreen.tsx` (footer bawah form)
- `src/app/components/ResetPasswordScreen.tsx`
- `src/app/components/ForgotPasswordScreen.tsx`
- `src/app/components/CreateNewPasswordScreen.tsx`
- `src/app/components/PasswordResetSuccessScreen.tsx`

## Implementation Checklist (urut eksekusi)

1. Buka `src/styles/theme.css`; tambah tiga class `.app-brand-screen-header`, `.app-brand-form-header`, `.app-brand-footer-strip` sesuai bagian **Detailed Specifications**; jalankan build dev satu kali — jika `@apply` gagal untuk `env()`, pecah util screen header: class CSS untuk bagian non-env + tetap `pt-[env(safe-area-inset-top,0px)]` di TSX pada div yang sama.
2. `LoginScreen.tsx`: ganti wrapper header luar ke `app-brand-screen-header` (+ tambahan `shadow-lg` hanya jika dibutuhkan — default ikut util `shadow-md`).
3. `LoginFormScreen.tsx`: sama seperti item 2.
4. `MainDashboard.tsx`: sama — blok header beranda.
5. `RegisterScreen.tsx`: header atas → util screen; footer → util footer-strip.
6. `ProfileScreen.tsx`: screen header → util.
7. `ResetPasswordScreen.tsx`: screen header + footer → util masing-masing.
8. `ForgotPasswordScreen.tsx`: screen header + footer → util.
9. `CreateNewPasswordScreen.tsx`: screen header + footer → util.
10. `PasswordResetSuccessScreen.tsx`: strip atas + footer → util screen + footer (strip atas tanpa konten tetap pakai util screen atau util khusus `min-h-[8rem]` tanpa flex anak — sesuaikan dengan hasil langkah 1).
11. `DataTrsScreen.tsx`: screen header → util.
12. `JlhKeluargaDataScreen.tsx`: screen header → util; form header → `app-brand-form-header`.
13. `DataPenghasilanScreen.tsx`: screen + form header.
14. `DataPengelolaScreen.tsx`: screen + form header.
15. `MemberDataScreen.tsx`: screen + form header.
16. `LODataScreen.tsx`: screen + form header.
17. `AODataScreen.tsx`: screen + form header.
18. `KetuaKSDataScreen.tsx`: screen + form header.
19. `SekretarisKSDataScreen.tsx`: screen + form header.
20. `KelompokSahabatScreen.tsx`: outer screen header → util (**pertahankan** `shadow-lg` dengan menambah class Tailwind setelah util jika util memakai `shadow-md`); form header → `app-brand-form-header`.
21. `DataKunjunganContent.tsx`: form header bar → `app-brand-form-header` saja (tidak ada screen header di file ini).
22. Uji cepat di browser/device: buka satu modul dengan modal Tambah/Ubah — pastikan judul dan X sejajar vertikal; buka Register — footer copyright terpusat; role user & admin (menu berbeda, layar sama).

## Risks / Catatan

- **`@apply` + arbitrary values / env()**: beberapa setup Tailwind membatasi `@apply` untuk `env()`; siapkan fallback (split class).
- **KelompokSahabat `shadow-lg`**: jangan hilangkan secara tidak sengaja saat menggabungkan class.
- **Jangan** mengubah folder **Web Admin**.
- Scope tidak termasuk mengubah isi **AlertDialogHeader** (bukan strip brand).
