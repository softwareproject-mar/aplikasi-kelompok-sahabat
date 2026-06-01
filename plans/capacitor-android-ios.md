# Plan: Capacitor – Bungkus Web ke Android (Windows) & iOS (Mac nanti)

## Context

- Project ini adalah React + Vite + TypeScript, build output ke `dist/` (SPA).
- User ingin web ini dibungkus jadi aplikasi Android dan iOS dengan Capacitor.
- Fokus sekarang: build Android di Windows. iOS nanti di-build di Mac.
- Tidak mengubah fitur atau UI; hanya menambah lapisan Capacitor dan project native.

## Goal

1. Menambah Capacitor ke project sehingga hasil build web (`dist/`) bisa dijalankan di dalam app native (WebView).
2. Menyiapkan project Android dan bisa build APK/AAB di Windows.
3. Menyiapkan struktur untuk iOS agar nanti di Mac tinggal `cap add ios` / sync dan build di Xcode (dokumentasi dalam plan, eksekusi iOS tidak wajib di Windows).

## Detailed Specifications

### 1. Dependensi

- **Package yang ditambah:**
  - `@capacitor/core` (runtime di web view).
  - `@capacitor/cli` (dev dependency, untuk `cap` commands).
  - `@capacitor/android` (platform Android).
  - `@capacitor/ios` (platform iOS; opsional untuk fase Windows-only, tapi disarankan pasang agar `npx cap sync` konsisten).

- **Cara pasang (urutan):**
  ```bash
  npm install @capacitor/core
  npm install -D @capacitor/cli
  npm install @capacitor/android @capacitor/ios
  ```
  Atau satu baris: `npm install @capacitor/core @capacitor/android @capacitor/ios` dan `npm install -D @capacitor/cli`.

### 2. Base path Vite (wajib untuk Capacitor)

- **File:** `vite.config.ts`
- **Alasan:** Di Android/iOS, app load dari file system (bukan dari root server). Jika build pakai `base: '/'`, script dan asset pakai path absolut (`/assets/...`) dan bisa gagal load. Harus pakai path relatif.
- **Perubahan:** Tambah properti `base: './'` di object yang di-return `defineConfig({ ... })`.
- **Posisi:** Di tingkat root config, sejajar dengan `plugins`, `resolve`, `assetsInclude`.

### 3. Konfigurasi Capacitor

- **File baru:** `capacitor.config.ts` di **root project** (sejajar dengan `vite.config.ts`, `package.json`).
- **Isi (template):**
  - Import: `import { CapacitorConfig } from '@capacitor/cli';`
  - Export default config object dengan:
    - `appId`: ID unik reverse-DNS, contoh `com.kopdit.obormas` (boleh disesuaikan).
    - `appName`: nama tampilan app, contoh `Kelompok Sahabat Obor Mas`.
    - `webDir`: `'dist'` (sesuai output Vite).
  - Opsional: `server` tidak wajib diisi dulu; bila nanti perlu live reload, bisa tambah `server.url` dan `server.cleartext`.
- **Tidak** membuat file lewat `npx cap init` jika kita sudah menulis `capacitor.config.ts` manual (init akan generate file yang sama; pilih satu saja).

### 4. Build web sebelum menambah platform

- **Perintah:** `npm run build` (atau `pnpm build`).
- **Pastikan:** Setelah build, folder `dist/` ada dan berisi `index.html` serta folder `assets/`. Ini wajib sebelum `cap add android` / `cap add ios`.

### 5. Menambah platform Android dan iOS

- **Urutan perintah (di root project):**
  1. `npx cap add android`
  2. `npx cap add ios` (boleh ditunda kalau hanya fokus Windows; kalau sudah install `@capacitor/ios`, bisa di-add agar struktur siap untuk Mac).
- **Hasil:** Terbentuk folder `android/` dan `ios/` di root. Folder ini disarankan di-commit (best practice Capacitor).

### 6. Copy/sync web build ke native project

- **Perintah:** `npx cap sync`.
- **Fungsi:** Copy isi `webDir` (dist) ke `android/app/src/main/assets/public` (dan iOS equivalent), serta sync dependency native.
- **Kapan:** Setiap kali setelah `npm run build` dan ingin menjalankan atau build app native.

### 7. Menjalankan / build Android di Windows

- **Opsi A – Android Studio (disarankan):**
  - Buka Android Studio → Open → pilih folder `android/` di root project.
  - Tunggu Gradle sync.
  - Run ke emulator atau device (tombol Run), atau Build → Build Bundle(s) / APK(s) untuk menghasilkan AAB/APK.
- **Opsi B – CLI (jika Android SDK dan build-tools terpasang):**
  - Dari root: `npx cap run android` (butuh environment Android SDK).
  - Atau masuk ke `android/` dan jalankan `./gradlew assembleDebug` (atau `assembleRelease`).
- **Prasyarat Windows:** Android Studio dan/atau Android SDK + build-tools terpasang; environment variable ANDROID_HOME (atau ANDROID_SDK_ROOT) diset bila pakai CLI.

### 8. iOS (untuk nanti di Mac)

- **Tidak dijalankan di Windows.** Di Mac nanti:
  - Pastikan sudah `npm run build` dan `npx cap sync`.
  - Buka folder `ios/` di Xcode: `npx cap open ios` atau buka Xcode → Open `ios/App/App.xcworkspace`.
  - Pilih device/simulator dan Run, atau Archive untuk distribusi.
- **Prasyarat:** macOS, Xcode, CocoaPods (biasanya sudah terpasang dengan Xcode).

### 9. Script di package.json (opsional tapi disarankan)

- **File:** `package.json`
- **Tambahan di `scripts`:**
  - `"cap:sync": "npx cap sync"` — untuk sync setelah build.
  - `"cap:android": "npx cap open android"` — buka project Android di Android Studio.
  - `"cap:ios": "npx cap open ios"` — buka project iOS di Xcode (berguna nanti di Mac).
- **Tidak mengubah** script `build` atau `dev` yang sudah ada.

### 10. .gitignore

- **File:** `.gitignore` (di root).
- **Jangan** ignore folder `android/` dan `ios/` (Capacitor merekomendasikan di-commit). Jika ada baris yang meng-ignore `android/` atau `ios/`, hapus atau comment agar folder platform ikut ter-commit.

### 11. Index.html dan entry point

- **Tidak perlu mengubah** `index.html` atau `src/main.tsx` untuk tahap minimal. Capacitor hanya memuat `dist/index.html` di WebView.
- **Opsional nanti:** Jika ingin deteksi platform (web vs native), bisa pakai `import { Capacitor } from '@capacitor/core'` dan `Capacitor.isNativePlatform()` di kode; tidak wajib untuk plan ini.

## Implementation Checklist

1. Pasang dependency: `@capacitor/core`, `@capacitor/cli` (dev), `@capacitor/android`, `@capacitor/ios`.
2. Di `vite.config.ts` tambah `base: './'` di config object.
3. Buat file `capacitor.config.ts` di root dengan `appId`, `appName`, `webDir: 'dist'`.
4. Jalankan `npm run build` (atau `pnpm build`) dan pastikan folder `dist/` beserta `index.html` ada.
5. Jalankan `npx cap add android`.
6. Jalankan `npx cap add ios` (atau tunda sampai di Mac).
7. Jalankan `npx cap sync`.
8. Tambah script di `package.json`: `cap:sync`, `cap:android`, `cap:ios` (opsional).
9. Cek `.gitignore`: pastikan `android/` dan `ios/` tidak di-ignore.
10. Verifikasi: buka project Android di Android Studio dari folder `android/`, sync Gradle, jalankan ke emulator atau device (di Windows).

## Risks / Catatan

- **Base path:** Tanpa `base: './'`, asset dan script bisa 404 saat dijalankan di device/emulator. Setelah ubah base, tes sekali di browser (buka file `dist/index.html` lokal kalau perlu) untuk memastikan path tetap benar.
- **Windows:** Build iOS tidak bisa di Windows; hanya Android. Untuk iOS tetap perlu Mac + Xcode.
- **Environment:** Build Android di Windows membutuhkan Android Studio (atau minimal Android SDK + Gradle). Jika belum terpasang, user harus install dulu.
- **App ID:** `appId` di `capacitor.config.ts` harus unik; untuk publish store nanti sebaiknya pakai domain/organisasi yang konsisten (contoh `com.kopdit.obormas`).
