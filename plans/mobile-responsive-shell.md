# Plan: Shell responsif + daftar Kelompok berbasis kartu

## Context

- Aplikasi React + Vite + Tailwind v4 + Capacitor; shell utama di `MainDashboard` memakai `min-h-screen` / `h-screen` (setara `100vh`) dan kartu `max-w-sm`.
- `KelompokSahabatScreen` memakai `min-h-screen` lagi di dalam area yang sudah `flex-1 min-h-0 overflow-y-auto`, berpotensi scroll/tinggi tidak konsisten di browser mobile.
- Tab Kelompok memakai `<table>` dengan banyak kolom + `overflow-x-auto`, sehingga di HP terasa “memanjang” dan tidak seragam dengan layar lain.
- Header beranda memakai `whitespace-nowrap` pada judul/subjudul; aman di lebar tetap ~384px tetapi rapuh jika `max-w-sm` diubah nanti.
- `index.html` sudah `viewport-fit=cover`; `.app-brand-screen-header` sudah `safe-area-inset-top`; bottom nav belum memakai `safe-area-inset-bottom`.

## Goal

1. Menyelaraskan **tinggi viewport** memakai **dynamic viewport** (`dvh`) pada semua layar “full card” (login, dashboard, auth) agar perilaku lebih konsisten saat bilah alamat mobile muncul/hilang.
2. Menghilangkan **`min-h-screen` bersarang** pada `KelompokSahabatScreen` agar root mengisi parent flex (`flex-1 min-h-0`) tanpa memaksa tinggi viewport ganda.
3. Mengganti daftar tab Kelompok dari **tabel lebar** menjadi **daftar kartu** yang muat lebar `max-w-sm` tanpa scroll horizontal wajib.
4. Menyamakan **modal form** Kelompok dengan pola lebar/tinggi modal layar data lain (`max-w-[92%]`, tinggi relatif `dvh` bila dipakai).
5. Menambah **padding aman bawah** pada bottom navigation agar jarak ke home indicator konsisten antar perangkat.

## Detailed Specifications

### A. Rantai tinggi root (`#root` → layar penuh)

**File:** `src/styles/theme.css` (blok `@layer base`, setelah aturan `body` yang ada)

- Tambahkan aturan agar `html`, `body`, dan `#root` memiliki tinggi penuh yang konsisten dengan viewport dinamis:
  - `html, body { height: 100%; }`
  - `#root { min-height: 100dvh; height: 100%; display: flex; flex-direction: column; }`  
  (Jika bentrok dengan utility lain pada `#root`, sesuaikan hanya `#root` tanpa mengubah perilaku komponen di dalamnya kecuali yang tertera di plan ini.)

**File:** `src/app/App.tsx`

- Pada wrapper paling luar (`div` dengan `size-full`), ganti menjadi kelas yang mengisi kolom flex root: `className="flex min-h-0 flex-1 flex-col"` (atau setara: `min-h-0 flex-1` + `flex flex-col`) supaya anak layar penuh bisa `flex-1 min-h-0`.

### B. Layar kartu auth / splash / dashboard (polar `dvh` + safe area bawah)

**Pola yang harus sama di semua file berikut:**

- Wrapper luar: `min-h-dvh` (bukan `min-h-screen`), tetap `flex items-center justify-center` bila desain memusatkan kartu.
- Kartu dalam: `h-dvh max-h-dvh` (ganti `h-screen`), tetap `max-w-sm`, tetap `overflow-hidden` + `flex flex-col` seperti sekarang.

**File yang diubah (satu per satu, isi className disesuaikan tanpa mengubah logika):**

- `src/app/components/MainDashboard.tsx`
- `src/app/components/LoginScreen.tsx`
- `src/app/components/LoginFormScreen.tsx`
- `src/app/components/ForgotPasswordScreen.tsx`
- `src/app/components/CreateNewPasswordScreen.tsx`
- `src/app/components/ResetPasswordScreen.tsx`
- `src/app/components/PasswordResetSuccessScreen.tsx`
- `src/app/components/WelcomeSplashScreen.tsx`
- `src/app/components/RegisterScreen.tsx` — inner card saat ini `min-h-screen`; selaraskan ke **`h-dvh max-h-dvh overflow-hidden flex flex-col`** seperti layar auth lain (bukan `min-h-screen` saja).

**File:** `src/app/components/MainDashboard.tsx` — bottom navigation

- Pada `div` pembungkus bottom nav (yang berisi `border-t ... py-2.5`), tambahkan padding bawah aman, misalnya gabungan kelas Tailwind:  
  `pb-[max(0.625rem,env(safe-area-inset-bottom,0px))]`  
  dan **kurangi** atau sesuaikan `py-2.5` agar total vertikal tidak dobel (mis. `pt-2.5` saja + `pb-[max(...)]`).

### C. Header beranda (teks tidak memaksa satu baris)

**File:** `src/app/components/MainDashboard.tsx`

- Pada judul `h1.app-header-title` dan `p` subjudul: hapus `whitespace-nowrap`.
- Pada container teks (`div` dengan `flex-1 min-w-0`): pastikan tetap `min-w-0`; tambahkan `break-words` atau `text-pretty` (pilih satu, konsisten) agar teks bisa wrap di lebar sempit tanpa overflow horizontal.

### D. Kelompok Sahabat — root & modal

**File:** `src/app/components/KelompokSahabatScreen.tsx`

1. **Root container** (return paling luar, saat ini `min-h-screen ... flex flex-col`):  
   Ganti menjadi **`flex flex-1 flex-col min-h-0 w-full`** + kelas gradient background yang sama. Jangan memakai `min-h-screen` di komponen ini.

2. **Area konten utama** (div dengan `flex-1 flex flex-col min-h-0` dan conditional overflow):  
   Verifikasi setelah perubahan root, tab `kelompok` / `riwayat` / `kunjungan` tetap:  
   - kelompok: scroll vertikal pada area konten;  
   - riwayat/kunjungan: `overflow-hidden` + child `flex-1 min-h-0` tidak pecah.

3. **Modal tambah/edit** (overlay + panel putih):  
   - Panel: `w-full max-w-[92%]` (samakan dengan pola `MemberDataScreen` / layar data), ganti `max-w-[360px]`.  
   - Tinggi: `max-h-[85dvh]` menggantikan `max-h-[85vh]` jika masih memakai `vh`.

### E. Kelompok Sahabat — daftar kartu menggantikan tabel

**File:** `src/app/components/KelompokSahabatScreen.tsx`

- Hapus (atau komentar tidak diperbolehkan — **hapus**) blok `<table>` beserta `<thead>`/`<tbody>` untuk tampilan daftar kelompok pada tab `kelompok` saat `!showAddForm && !showEditForm`.
- Ganti dengan **mapping `filteredKelompokData.map`** ke elemen kartu, satu kartu per baris data, dalam container `space-y-3` (atau jarak setara) di dalam `div` dengan `rounded-2xl` / border sesuai gaya tabel sebelumnya (tetap `bg-white rounded-2xl shadow-lg border` di wrapper list jika ingin satu “panel”).
- **Isi minimal tiap kartu (wajib):**
  - Baris atas: nama kelompok (`namaKelompok`) sebagai judul utama (`font-semibold`, ukuran teks konsisten dengan kartu di `RiwayatAktivitasContent`, mis. `text-[14px]`–`text-base`); di kanan badge status (reuse class span status Aktif/Nonaktif yang sama seperti di sel tabel).
  - Baris berikut: `ID Kelompok: {idKelompok}`.
  - Blok detail ringkas dengan `text-xs text-gray-600` `space-y-1`: **ID Ketua KS**, **ID Sekretaris**, **ID LO**, **ID AO**, **ID Pengelola** (tampilkan nilai atau `-`).
  - **Alamat:** `line-clamp-3` atau `break-words` agar tidak meluber horizontal.
  - **Tanggal status:** satu baris label kecil.
  - **Aksi:** tombol Edit dan Hapus yang memanggil **handler yang sama** seperti pada baris tabel (set state `editingKelompok`, `showEditForm`, `kelompokToDelete`, dll.) — tidak mengubah logika bisnis.
- **Nomor urut:** tampilkan `(currentPage - 1) * itemsPerPage + index + 1` di pojok kartu atau sebagai prefix baris pertama (sama dengan tabel).
- **Pagination** di bawah list: **tetap** seperti sekarang (blok `itemsPerPage`, tombol prev/next) tanpa mengubah state `currentPage` / `itemsPerPage` / `lastPage`.

## Implementation Checklist

1. Edit `src/styles/theme.css`: di `@layer base`, tambahkan aturan tinggi untuk `html`, `body`, dan `#root` sesuai bagian A (flex column pada `#root` + `min-height: 100dvh` sesuai spesifikasi).
2. Edit `src/app/App.tsx`: ubah class wrapper root aplikasi dari `size-full` menjadi rantai flex yang mengisi `#root` (`flex flex-1 flex-col min-h-0` atau setara).
3. Edit `src/app/components/MainDashboard.tsx`: outer wrapper `min-h-screen` → `min-h-dvh`; inner kartu `h-screen` → `h-dvh max-h-dvh`; bottom nav tambahkan padding bawah safe area dan sesuaikan padding vertikal agar tidak dobel.
4. Edit `src/app/components/MainDashboard.tsx`: hapus `whitespace-nowrap` pada judul/subjudul header beranda; tambahkan perilaku wrap (`break-words` atau `text-pretty`) pada container teks dengan `min-w-0`.
5. Edit `src/app/components/LoginScreen.tsx`: outer `min-h-screen` → `min-h-dvh`; inner `h-screen` → `h-dvh max-h-dvh`.
6. Edit `src/app/components/LoginFormScreen.tsx`: sama seperti item 5.
7. Edit `src/app/components/ForgotPasswordScreen.tsx`: sama seperti item 5.
8. Edit `src/app/components/CreateNewPasswordScreen.tsx`: sama seperti item 5.
9. Edit `src/app/components/ResetPasswordScreen.tsx`: sama seperti item 5.
10. Edit `src/app/components/PasswordResetSuccessScreen.tsx`: sama seperti item 5.
11. Edit `src/app/components/WelcomeSplashScreen.tsx`: sama seperti item 5.
12. Edit `src/app/components/RegisterScreen.tsx`: outer `min-h-dvh`; inner kartu selaraskan ke `h-dvh max-h-dvh overflow-hidden flex flex-col` (bukan hanya `min-h-screen`).
13. Edit `src/app/components/KelompokSahabatScreen.tsx`: root ganti `min-h-screen` menjadi `flex flex-1 flex-col min-h-0 w-full` + background gradient yang sama.
14. Edit `src/app/components/KelompokSahabatScreen.tsx`: modal form — `max-w-[360px]` → `max-w-[92%]`; `max-h-[85vh]` → `max-h-[85dvh]` jika ada.
15. Edit `src/app/components/KelompokSahabatScreen.tsx`: ganti blok tabel daftar kelompok dengan daftar kartu sesuai bagian E (field wajib, aksi sama, pagination tidak diubah).
16. Jalankan `pnpm run build` (atau `npm run build`) di root proyek UI; perbaiki error TypeScript/eslint jika muncul.
17. Verifikasi manual: login → dashboard → menu Kelompok Sahabat (scroll daftar + pagination + tambah/edit/hapus); tab Riwayat & Kunjungan dari bottom nav; bottom nav tidak tertutup home indicator pada perangkat dengan inset bawah; layar auth tidak “melompat” ekstrem saat scroll address bar (perbandingan sebelum/sesudah).

## Risks / Catatan

- **`dvh`**: didukung browser modern; jika perlu fallback legacy, bisa ditambahkan `min-height: 100vh` sebelum `100dvh` di CSS — opsional di luar checklist utama.
- **Mengubah `#root` ke flex column** bisa mempengaruhi layar yang tidak di daftar; checklist build + smoke test wajib.
- **Kartu panjang** jika alamat sangat panjang: mitigasi dengan `line-clamp` sudah tercantum; pertimbangkan “selengkapnya” di masa depan tanpa scope plan ini.
- **Export PDF/Excel** tidak diubah scope-nya kecuali jika depend pada DOM tabel — pastikan export memakai data state/API, bukan scraping DOM.
