# Plan: Data Kunjungan – Permission Kamera & Lokasi + Perilaku Ambil Lokasi

## Context

- **Foto bukti kunjungan:** Di HP, tombol "Ambil foto bukti kunjungan" tidak bisa membuka kamera karena di AndroidManifest tidak ada permission CAMERA; alur pakai `navigator.mediaDevices.getUserMedia`.
- **Ambil lokasi:** Saat `getCurrentPosition` gagal (lokasi mati / ditolak), kode mengisi koordinat default (-6.2, 106.816666) sehingga lokasi "bisa diambil tanpa nyalain lokasi". Di manifest juga belum ada permission lokasi. Harapan: lokasi hanya terisi bila benar-benar didapat; bila gagal, tampilkan pesan minta user menyalakan lokasi dan jangan isi default.

## Goal

- Kamera bisa dipakai di HP untuk foto bukti kunjungan (dengan menambah permission).
- Lokasi hanya terisi dari GPS yang nyata; bila gagal, tampilkan pesan "Aktifkan lokasi..." dan tombol "Coba lagi", tanpa mengisi koordinat default.

## Detailed Specifications

### 1. Android permission (manifest)

- **File:** `android/app/src/main/AndroidManifest.xml`
- **Lokasi:** Di dalam blok `<!-- Permissions -->`, setelah `uses-permission INTERNET`.
- **Tambah dua baris:**
  - `<uses-permission android:name="android.permission.CAMERA" />`
  - `<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />`
- Tidak mengubah urutan atau atribut permission yang sudah ada.

### 2. DataKunjunganContent – state lokasi error

- **File:** `src/app/components/DataKunjunganContent.tsx`
- **Tambah state:** Satu state untuk pesan error lokasi, mis. `locationError: string | null`.
  - Nama state: `locationError`.
  - Inisialisasi: `useState<string | null>(null)`.
  - Posisi: setelah state `gpsLoading` (sekitar baris 120).

### 3. DataKunjunganContent – handleAmbilLokasi

- **File:** `src/app/components/DataKunjunganContent.tsx`
- **Fungsi:** `handleAmbilLokasi` (sekitar baris 322–341).
- **Perubahan:**
  - Di awal fungsi (sebelum `if (!navigator.geolocation)`): panggil `setLocationError(null)`.
  - Di blok `if (!navigator.geolocation)`: jangan set `formLat`/`formLng` ke -6.2/106.816666. Ganti dengan: set pesan error ke state (mis. "Geolokasi tidak didukung."), panggil `setGpsLoading(false)`, lalu `return`.
  - Di callback sukses `getCurrentPosition`: tetap set `formLat` dan `formLng` dari `pos.coords`; tambah `setLocationError(null)`; panggil `setGpsLoading(false)`.
  - Di callback error `getCurrentPosition`: jangan set `formLat`/`formLng` ke -6.2/106.816666. Ganti dengan: set pesan error ke state (teks tetap: "Aktifkan lokasi di pengaturan perangkat, lalu tekan Ambil Lokasi lagi."), lalu `setGpsLoading(false)`.

### 4. DataKunjunganContent – resetForm

- **File:** `src/app/components/DataKunjunganContent.tsx`
- **Fungsi:** `resetForm` (sekitar baris 155–185).
- **Perubahan:** Di dalam `resetForm`, setelah `setFormLng(null)` (atau di ujung reset field form), tambah satu baris: `setLocationError(null)`.

### 5. DataKunjunganContent – UI blok Lokasi

- **File:** `src/app/components/DataKunjunganContent.tsx`
- **Lokasi:** Blok dengan label "Lokasi" dan tombol "Ambil Lokasi" (sekitar baris 778–819).
- **Struktur saat ini:** `{!formLat ? ( gpsLoading ? ( ... loading ... ) : ( button Ambil Lokasi ) ) : ( ... tampil lat/lng + Ambil Ulang ... )}`.
- **Perubahan:** Di cabang `!formLat`:
  - Jika `gpsLoading` true: tampilkan seperti sekarang (spinner + "Mengambil lokasi GPS...").
  - Jika `locationError` tidak null: tampilkan paragraf berisi `locationError` (class/style konsisten dengan teks error lain, mis. `text-red-600`/`text-sm`) dan satu tombol "Coba lagi" yang memanggil `handleAmbilLokasi` (style konsisten dengan tombol "Ambil Lokasi").
  - Jika tidak loading dan tidak error: tampilkan tombol "Ambil Lokasi" seperti sekarang.
- Tidak mengubah tampilan ketika `formLat` sudah terisi (tampil lat/lng + "Ambil Ulang Lokasi").

### 6. File yang tidak diubah

- Service layer (dataKunjunganService, dll.), komponen lain, dan konfigurasi selain AndroidManifest tidak diubah dalam plan ini.
- Tidak menambah dependency (tidak pakai Capacitor Camera atau Geolocation plugin di plan ini).

## Implementation Checklist

1. Buka `android/app/src/main/AndroidManifest.xml`; di dalam blok `<!-- Permissions -->`, setelah baris `uses-permission INTERNET`, tambah `<uses-permission android:name="android.permission.CAMERA" />` dan `<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />`.
2. Buka `src/app/components/DataKunjunganContent.tsx`; tambah state `locationError` dengan `useState<string | null>(null)` setelah state `gpsLoading`.
3. Di `handleAmbilLokasi`, di awal fungsi tambah `setLocationError(null)`.
4. Di `handleAmbilLokasi`, di blok `if (!navigator.geolocation)` hapus `setFormLat(-6.2)` dan `setFormLng(106.816666)`; ganti dengan set state error (pesan "Geolokasi tidak didukung."), `setGpsLoading(false)`, lalu `return`.
5. Di callback sukses `getCurrentPosition` tambah `setLocationError(null)` (sebelum atau sesudah set formLat/formLng).
6. Di callback error `getCurrentPosition` hapus `setFormLat(-6.2)` dan `setFormLng(106.816666)`; ganti dengan set state error (pesan "Aktifkan lokasi di pengaturan perangkat, lalu tekan Ambil Lokasi lagi.") dan `setGpsLoading(false)`.
7. Di fungsi `resetForm` tambah `setLocationError(null)` (setelah reset formLat/formLng atau di ujung reset field form).
8. Di blok UI "Lokasi", di cabang `!formLat`: tambah kondisi untuk `locationError`: bila `locationError` tidak null, tampilkan paragraf dengan isi `locationError` dan tombol "Coba lagi" yang memanggil `handleAmbilLokasi`; urutan kondisi: dahulu `gpsLoading`, lalu `locationError`, lalu tombol "Ambil Lokasi".

## Risks / Catatan

- Setelah tambah permission, di Android 6+ sistem akan meminta izin kamera dan lokasi saat pertama dipakai (runtime prompt). Pastikan user mengizinkan agar kamera dan lokasi berfungsi.
- Jika getUserMedia tetap gagal di WebView meski permission sudah ada, langkah berikut adalah mempertimbangkan plugin Capacitor Camera (di luar scope plan ini).
- Teks pesan error lokasi bisa disesuaikan lagi (mis. lebih singkat) asal makna "minta nyalakan lokasi" tetap jelas.
