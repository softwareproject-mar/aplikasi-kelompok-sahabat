# Plan: Data Kunjungan GPS Retry Tanpa Restart App

## Context
- Di `DataKunjunganContent`, pengambilan lokasi memakai `navigator.geolocation.getCurrentPosition`.
- Kasus saat ini: ketika GPS awalnya OFF lalu dinyalakan kembali, tombol `Coba lagi` masih gagal sampai app di-close/reopen.
- Permission di Android sudah `Allow all the time`, jadi akar masalah lebih ke lifecycle provider/refresh state lokasi saat app tetap aktif.

## Goal
- Tombol `Coba lagi` berhasil mengambil lokasi tanpa perlu keluar aplikasi.
- Error lokasi lebih informatif sesuai tipe kegagalan (`permission`, `provider`, `timeout`).
- Proses retry stabil saat user kembali dari settings lokasi (GPS baru dinyalakan).

## Detailed Specifications
- **File diubah:** `src/app/components/DataKunjunganContent.tsx`
  - Tambah state ref untuk request lokasi aktif agar callback lama tidak meng-overwrite hasil callback baru.
  - Ganti `handleAmbilLokasi` menjadi alur retry bertahap:
    - tahap 1: `getCurrentPosition` dengan `enableHighAccuracy: false`, timeout moderat.
    - tahap 2 (fallback): `getCurrentPosition` dengan `enableHighAccuracy: true`, timeout lebih panjang.
  - Tambah parser error geolocation berdasarkan `GeolocationPositionError.code`:
    - `1` (permission denied): pesan instruksi izin aplikasi.
    - `2` (position unavailable): pesan GPS/provider belum siap.
    - `3` (timeout): pesan retry + instruksi aktifkan lokasi presisi.
  - Tambah listener lifecycle aplikasi (Capacitor `App.addListener("appStateChange")`) untuk mendeteksi saat app kembali foreground:
    - jika sebelumnya gagal karena provider unavailable/timeout dan user menekan `Coba lagi`, trigger retry otomatis satu kali ketika app active kembali.
  - Pastikan cleanup listener lifecycle saat unmount untuk mencegah memory leak.
  - Pastikan tombol `Coba lagi` memanggil jalur retry yang sama, bukan sekadar set state.
- **File diubah (jika diperlukan izin/plugin):**
  - `package.json` (jika perlu `@capacitor/app` secara eksplisit di dependency).
  - `src/app/components/DataKunjunganContent.tsx` import `App` dari `@capacitor/app`.

## Implementation Checklist
1. Tambahkan import yang dibutuhkan di `DataKunjunganContent` (`App` Capacitor dan tipe error geolocation lokal).
2. Tambahkan state/ref baru untuk:
   - penanda request lokasi terbaru (request token/counter),
   - penanda alasan gagal terakhir,
   - penanda retry otomatis saat kembali dari settings.
3. Buat helper `mapGeolocationErrorToMessage(error)` di `DataKunjunganContent` untuk memetakan `error.code` ke pesan yang spesifik.
4. Buat helper async `requestLocationOnce(options)` berbasis Promise untuk membungkus `navigator.geolocation.getCurrentPosition`.
5. Implementasikan helper async `requestLocationWithRetry()`:
   - eksekusi low-accuracy terlebih dahulu,
   - fallback high-accuracy jika gagal tertentu,
   - hanya update state jika request token masih yang terbaru.
6. Refactor `handleAmbilLokasi()` agar:
   - reset error lama,
   - set loading,
   - memanggil `requestLocationWithRetry`,
   - mengisi `formLat/formLng` saat sukses,
   - menyimpan reason gagal untuk kebutuhan auto-retry.
7. Tambahkan listener `App.addListener("appStateChange")` di `useEffect`:
   - saat `isActive === true` dan ada penanda pending retry, jalankan `handleAmbilLokasi()` otomatis satu kali.
8. Tambahkan cleanup listener di `useEffect` return cleanup.
9. Sesuaikan teks pesan error di area lokasi agar lebih actionable berdasarkan reason (`permission`, `provider`, `timeout`).
10. Verifikasi logic tombol `Coba lagi` tetap mengarah ke `handleAmbilLokasi()` yang sudah direfactor.
11. Jalankan pengecekan lints untuk `DataKunjunganContent.tsx` dan perbaiki jika ada issue baru.
12. Lakukan test manual skenario utama:
   - GPS OFF -> klik ambil lokasi (gagal),
   - nyalakan GPS dari settings -> kembali ke app -> klik `Coba lagi`,
   - pastikan koordinat langsung terisi tanpa restart app.

## Risks / Catatan
- WebView geolocation behavior bisa berbeda antar device; fallback dua tahap mengurangi risiko tapi tidak menghilangkan seluruh edge case hardware.
- Timeout terlalu pendek bisa terlihat seperti gagal palsu; timeout terlalu panjang bisa terasa lambat.
- Listener `appStateChange` harus dibersihkan, kalau tidak bisa memicu retry ganda.
- Jika plugin `@capacitor/app` belum tersinkron, perlu `npx cap sync android` setelah implementasi.
