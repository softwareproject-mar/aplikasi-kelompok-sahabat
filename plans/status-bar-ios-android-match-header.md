# Plan: Status Bar iOS & Android Seragam dengan Header App

## Context

- Aplikasi **Kelompok Sahabat Obor Mas** adalah **React + Vite + Capacitor 8** (WebView native).
- Header layar memakai class **`.app-brand-screen-header`** di `src/styles/theme.css`: **gradient horizontal** `linear-gradient(to right, var(--brand-orange-400), var(--brand-orange-500))` yaitu **`#fbbf24` → `#f59e0b`**, dengan **`padding-top: env(safe-area-inset-top)`** sehingga area di bawah notch/status bar ikut terisi background header.
- **Android** saat ini mengatur `android:statusBarColor` ke warna solid **`#E8A317`** (`colors.xml` → `statusBarBrandOrange`), **bukan** sama dengan token header (`#fbbf24` / `#f59e0b`).
- **`@capacitor/status-bar`** belum ada di `package.json`; penyesuaian runtime belum dilakukan dari JavaScript.
- **iOS**: `AppDelegate.swift` belum mengatur status bar; `Info.plist` memakai `UIViewControllerBasedStatusBarAppearance` = **true** (perilaku mengikuti view controller / plugin).
- Ada plan lama `plans/android-statusbar-full-orange-white-icons.md` yang menargetkan **ikon putih**; requirement terbaru adalah **seragam dengan header** dan **ikon yang terbaca di atas emas** — konsisten dengan teks header **`#1e4070`** (ikon status bar **gelap** / *dark content*).

## Goal

- **iPhone dan Android**: area status bar sistem (jam, baterai, sinyal) **selaras secara visual** dengan strip header emas aplikasi.
- **Satu pendekatan teknis** yang konsisten: status bar **transparan** (konten WebView/gradient header terlihat menyatu) + **gaya ikon gelap** (*dark icons*) agar kontras di atas latar emas.
- **Fallback** jika perangkat/OEM tidak menampilkan transparansi dengan baik: satu warna solid **canonical** yang disepakati dari palet brand (lihat spesifikasi di bawah).

## Detailed Specifications

### Warna canonical (untuk fallback solid & dokumentasi)

- **Hex fallback / dokumentasi sinkron native:** `#f59e0b` (= **`--brand-orange-500`** di `theme.css`), sebagai representasi tunggal header (ujung kanan gradient) untuk resource Android/iOS bila solid diperlukan.
- **Sumber kebenaran palet web** tetap `src/styles/theme.css` (`:root`); nilai di native wajib **dicatat** berdampingan (komentar) agar tidak drift.

### 1. Dependency & sinkron Capacitor

- **File:** `package.json`
  - Tambah dependency **`@capacitor/status-bar`** versi major yang kompatibel dengan `@capacitor/core` **8.x** (sesuai lockfile proyek).
- Setelah perubahan JS/native config: jalankan **`npx cap sync`** (Android + iOS) di lingkungan pengembangan agar project native ter-register plugin.

### 2. Modul konfigurasi terpusat (hindari magic string tersebar)

- **File baru:** `src/config/nativeStatusBar.ts` (nama pasti ini)
  - Export konstanta:
    - `STATUS_BAR_BACKGROUND_TRANSPARENT = '#00000000'` (untuk mode transparan).
    - `STATUS_BAR_BACKGROUND_FALLBACK = '#f59e0b'` (untuk dokumentasi / optional fallback).
  - Export komentar satu baris yang merujuk ke `theme.css` (`--brand-orange-400`, `--brand-orange-500`).
  - **Tidak** mengimpor CSS; hanya duplikasi nilai hex yang didokumentasikan.

### 3. Bootstrap runtime (Web)

- **File:** `src/main.tsx`
  - Setelah `createRoot` / di awat lifecycle app (cukup **sekali** saat startup):
    - Cek **`Capacitor.isNativePlatform()`**; jika false, **skip** (browser desktop tidak memanggil plugin).
    - Panggil API `@capacitor/status-bar` secara berurutan (dengan `try/catch` agar kegagalan plugin tidak memutus render):
      1. `StatusBar.setOverlaysWebView({ overlay: true })` — konten (termasuk header) bisa memenuhi area di bawah status bar; gradient header + `safe-area-inset-top` menyambung visual.
      2. `StatusBar.setBackgroundColor({ color: STATUS_BAR_BACKGROUND_TRANSPARENT })` — status bar transparan sehingga terlihat warna header di belakangnya.
      3. `StatusBar.setStyle({ style: Style.Dark })` — ikon/teks status bar **gelap** (sesuai latar emas terang).
  - Import: `Capacitor` dari `@capacitor/core`, `StatusBar` + `Style` dari `@capacitor/status-bar`, konstanta dari `src/config/nativeStatusBar.ts`.

### 4. Capacitor config (opsional baseline)

- **File:** `capacitor.config.ts`
  - Tambah entri **`plugins.StatusBar`** (jika didukung skema Capacitor 8 untuk plugin ini) yang selaras dengan: overlay **true**, style **DARK**, background transparan — agar default native selaras sebelum JS hidup (bila plugin membaca config).

### 5. Android — tema & warna

- **File:** `android/app/src/main/res/values/colors.xml`
  - Ganti atau tambah resource:
    - `statusBarBrandOrange` (atau rename menjadi `statusBarBrand` jika tim setuju — jika rename, update semua referensi di `styles.xml`) nilai **`#f59e0b`** untuk **fallback** konsisten dengan brand **atau** pertahankan nama `statusBarBrandOrange` dengan nilai baru `#f59e0b`.
  - Tambah (opsional) `statusBarTransparent` = `#00000000` jika ingin referensi XML untuk transparan (bisa juga `@android:color/transparent`).
- **File:** `android/app/src/main/res/values/styles.xml`
  - Untuk **`AppTheme`**, **`AppTheme.NoActionBar`**, **`AppTheme.NoActionBarLaunch`**:
    - Set `android:statusBarColor` ke **transparan** (`@android:color/transparent` atau `#00000000`).
    - Set `android:windowLightStatusBar` ke **`true`** (ikon gelap di atas latar terang).
    - Pastikan `android:windowDrawsSystemBarBackgrounds` **true** (jika belum ada, tambahkan) agar transparansi status bar berperilaku benar pada API modern.
  - **Splash** (`AppTheme.NoActionBarLaunch`): jika splash tampak “pecah” dengan status bar transparan, pertimbangkan **tetap** solid `#f59e0b` hanya untuk style launch — keputusan ini **wajib** satu baris di checklist eksekusi: either (A) splash sama transparan atau (B) splash solid brand — pilih **(B)** untuk menghindari flash putih di cold start: **splash theme tetap solid `#f59e0b`** + `windowLightStatusBar` true; setelah app load, JS plugin menimpa ke transparan + overlay.

### 6. iOS — Info.plist & verifikasi

- **File:** `ios/App/App/Info.plist`
  - Pertahankan `UIViewControllerBasedStatusBarAppearance` = **true** (default Capacitor).
  - **Tidak** menambah `UIStatusBarStyle` global statis yang bertentangan dengan plugin kecuali dokumentasi Capacitor mengharuskan — prioritas **plugin + Bridge**.
- Setelah `cap sync`: pastikan **Podfile** / target Xcode memuat pod plugin Status Bar (biasanya otomatis).
- Uji di perangkat: status bar **transparan** dengan konten emas di belakang; jika iOS masih menampilkan latar putih di WebView di zona atas, tangani di fase eksekusi dengan memverifikasi **`viewport-fit=cover`** sudah ada di `index.html` (sudah ada) dan tidak ada margin atas body yang memaksa putih.

### 7. MainActivity (Android)

- **File:** `android/app/src/main/java/com/kopdit/obormas/MainActivity.java`
  - Hanya **audit**: pastikan tidak ada kode baru yang memanggil `WindowCompat` / `setStatusBarColor` manual yang menimpa plugin. Jika tidak ada, **tanpa perubahan**.

### 8. Dokumentasi silang di CSS (satu baris)

- **File:** `src/styles/theme.css`
  - Di blok `.app-brand-screen-header` atau dekat variabel `--brand-orange-*`, tambah **komentar satu baris**: native status bar (Android/iOS) diset transparan + Style.Dark; fallback solid `#f59e0b` di `colors.xml`.

## Implementation Checklist (urut, atomik)

1. Tambahkan dependency `@capacitor/status-bar` di `package.json` (versi kompatibel Capacitor 8).
2. Jalankan instal package manager proyek (mis. `pnpm add` / `npm install`) di root app **Kelompok Sahabat Obor Mas**.
3. Buat file `src/config/nativeStatusBar.ts` berisi konstanta transparan + fallback `#f59e0b` dan komentar rujukan ke `theme.css`.
4. Edit `src/main.tsx`: import Capacitor, StatusBar, Style, dan konstanta; tambahkan fungsi async `configureNativeStatusBar()` yang memanggil `setOverlaysWebView(true)`, `setBackgroundColor(transparent)`, `setStyle(Dark)` dengan guard `isNativePlatform` + `try/catch`; panggil fungsi tersebut sekali saat startup (boleh tanpa await blocking UI — fire-and-forget dengan `.catch` ke console).
5. Edit `capacitor.config.ts`: tambah `plugins.StatusBar` sesuai dokumentasi resmi plugin jika tersedia untuk Capacitor 8.
6. Edit `android/app/src/main/res/values/colors.xml`: set warna status bar brand ke `#f59e0b` (untuk konsistensi fallback/splash); tambahkan atau gunakan transparan untuk tema utama sesuai langkah 7.
7. Edit `android/app/src/main/res/values/styles.xml`: untuk `AppTheme` dan `AppTheme.NoActionBar` — `statusBarColor` transparan, `windowLightStatusBar` true, `windowDrawsSystemBarBackgrounds` true.
8. Edit `android/app/src/main/res/values/styles.xml`: untuk `AppTheme.NoActionBarLaunch` — **solid** `#f59e0b` pada `statusBarColor`, `windowLightStatusBar` true (splash cold start).
9. Audit `MainActivity.java`: konfirmasi tidak ada override status bar; jika bersih, tidak ubah file.
10. Jalankan `npx cap sync` dari root proyek.
11. Buka Xcode workspace iOS, pastikan build tidak error; jika CocoaPods perlu `pod install`, jalankan di folder `ios/App`.
12. Tambahkan satu baris komentar dokumentasi silang di `src/styles/theme.css` untuk native sync.
13. Verifikasi manual **Android**: cold start → splash → layar login; status bar selaras dengan header emas; ikon jam/baterai gelap dan terbaca.
14. Verifikasi manual **iPhone**: sama seperti Android; periksa notch/Dynamic Island.
15. (Opsional) Jalankan TypeScript check / lint pada file yang disentuh.

## Risks / Catatan

- **OEM Android** kadang menormalisasi warna status bar atau mengabaikan transparansi pada tema tertentu — fallback solid `#f59e0b` + Style.Dark tetap menjadi cadangan visual yang konsisten dengan brand.
- **Perbedaan gradient vs satu warna**: dengan transparansi, pengguna melihat **gradient** header di area status bar; dengan fallback solid, hanya **satu** rona (`#f59e0b`), sedikit berbeda dari ujung kiri `#fbbf24` — trade-off diterima untuk OEM bermasalah.
- Plan lama `android-statusbar-full-orange-white-icons.md` **bertentangan** dengan pilihan **Style.Dark**; saat eksekusi, **utamakan plan ini** untuk requirement “seragam dengan header” + ikon gelap.

## Persetujuan

Plan ini dieksekusi hanya setelah user mengirim **`ENTER EXECUTE MODE`** (protokol RIPER-5).
