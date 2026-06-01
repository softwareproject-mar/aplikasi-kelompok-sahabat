# Plan: Android Status Bar Full Orange + White Icons

## Context
- Saat ini bagian status bar Android (jam, baterai, sinyal) masih tampil hitam/default di beberapa kondisi device.
- User ingin tampilan atas full oranye, termasuk status bar sistem, dengan ikon/jam berwarna putih.
- Aplikasi menggunakan Capacitor Android dengan tema native (`styles.xml`) dan layer web (React).

## Goal
- Status bar Android selalu berwarna oranye brand.
- Ikon status bar (jam, baterai, sinyal) selalu putih.
- Hasil konsisten di emulator dan perangkat fisik.

## Detailed Specifications
- **File diubah:** `android/app/src/main/res/values/styles.xml`
  - Tambahkan atribut tema untuk warna status bar oranye pada `AppTheme`/`AppTheme.NoActionBar`.
  - Tambahkan pengaturan agar icon style status bar tetap light (putih), bukan dark icons.
  - Pastikan konfigurasi kompatibel dengan AppCompat/DayNight yang saat ini dipakai.

- **File diubah:** `android/app/src/main/res/values/colors.xml` (jika belum ada warna yang tepat)
  - Definisikan warna oranye status bar sebagai color resource tunggal (mis. `statusBarBrandOrange`).
  - Sinkronkan dengan warna header app agar konsisten secara visual.

- **File diubah:** `capacitor.config.ts`
  - Tambahkan konfigurasi plugin Status Bar default:
    - style light content (ikon putih)
    - warna latar oranye.
  - Konfigurasi ini menjadi baseline runtime untuk mencegah device tertentu fallback ke default.

- **File diubah:** entry point app web (mis. `src/main.tsx` atau file bootstrap app saat start)
  - Set status bar via plugin `@capacitor/status-bar` saat aplikasi start:
    - `setStyle(light)` untuk ikon putih
    - `setBackgroundColor(orange)` untuk background oranye.
  - Guard agar hanya dijalankan di platform native (bukan web browser biasa).

- **File diubah:** `android/app/src/main/java/com/kopdit/obormas/MainActivity.java`
  - Verifikasi konfigurasi window tidak menimpa warna/status style saat `onCreate`/`onResume`.
  - Jika ada pengaturan yang berpotensi override status bar, sesuaikan agar selaras dengan target oranye+white.

## Implementation Checklist
1. Audit `styles.xml` untuk item status bar dan icon style yang sedang aktif.
2. Tambahkan/rapikan color resource oranye status bar di `colors.xml`.
3. Terapkan warna status bar oranye pada tema Android utama di `styles.xml`.
4. Terapkan icon/status bar light (putih) pada tema Android di `styles.xml`.
5. Tambahkan konfigurasi default Status Bar di `capacitor.config.ts`.
6. Tambahkan bootstrap runtime Status Bar di entry point app (`src/main.tsx` atau setara), dengan guard native-only.
7. Verifikasi `MainActivity.java` tidak menimpa style status bar menjadi default/gelap.
8. Jalankan lint TypeScript untuk file web yang berubah.
9. Jalankan `npx cap sync android` untuk mendorong perubahan config/plugin ke native project.
10. Build APK dan uji di perangkat fisik:
    - buka app cold start,
    - navigasi antar halaman,
    - pastikan status bar tetap oranye + ikon putih.
11. Uji fallback di emulator untuk memastikan konsistensi.
12. Dokumentasikan catatan final jika ada device-specific behavior.

## Risks / Catatan
- Beberapa OEM Android bisa override tampilan sistem bar pada mode hemat baterai/tema sistem tertentu.
- Kombinasi DayNight theme dan status bar light/dark flags bisa saling menimpa jika tidak disetel konsisten.
- Perubahan runtime perlu dijalankan cukup awal saat app bootstrap untuk menghindari flicker warna awal.
