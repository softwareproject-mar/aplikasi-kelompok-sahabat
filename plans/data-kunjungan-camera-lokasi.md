# Plan: Data Kunjungan – Kamera Langsung & Ambil Lokasi Terpisah

## Context

- Di `DataKunjunganContent.tsx`, Bukti Kunjungan saat ini menggunakan input file (`<input type="file" accept="image/*" capture="environment">`) yang bisa membuka galeri/file picker, bukan kamera murni.
- Latitude/longitude saat ini diambil otomatis (lewat GPS) hanya setelah foto dipilih, bukan via aksi terpisah "klik ambil lokasi".
- User ingin: (1) Hanya buka kamera dan ambil foto, (2) Lokasi diambil via tombol "Ambil Lokasi" terpisah (GPS).

## Goal

1. Mengganti upload foto menjadi capture foto langsung dari kamera via `getUserMedia`.
2. Memisahkan pengambilan lokasi ke tombol "Ambil Lokasi" yang memanggil `navigator.geolocation.getCurrentPosition`.

## Detailed Specifications

### File yang diubah

- `src/app/components/DataKunjunganContent.tsx` (satu-satunya file yang dimodifikasi).

### 1. Refs & State

**Hapus:**

- `fileInputRef` (useRef untuk input file).

**Tambah:**

- `showCameraOverlay` (useState boolean) – mengontrol tampil/tidak overlay kamera.
- `cameraError` (useState string | null) – pesan error jika getUserMedia gagal.
- `videoRef` (useRef\<HTMLVideoElement | null\>) – untuk preview stream kamera.
- `streamRef` (useRef\<MediaStream | null\>) – menyimpan stream agar bisa di-stop saat overlay ditutup.

### 2. Handler untuk Kamera (getUserMedia)

**Hapus:**

- `handleTakePhoto` (yang memanggil `fileInputRef.current?.click()`).
- `handleFileChange` – seluruh logic (FileReader, set formPhotoFile/formFoto, dan **hapus semua pemanggilan GPS di dalamnya**).

**Tambah:**

- `handleOpenCamera`: async function, memanggil `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })`, assign stream ke `videoRef.current.srcObject`, set `showCameraOverlay(true)`, handle error (set `cameraError`).
- `handleCapturePhoto`: function, ambil frame dari `videoRef.current` ke canvas, `canvas.toBlob()` → konversi ke `File`, set `formPhotoFile` dan `formFoto` (via `FileReader.readAsDataURL` untuk preview), panggil `handleCloseCamera`.
- `handleCloseCamera`: function, stop tracks di `streamRef.current`, set `streamRef.current = null`, set `videoRef.current.srcObject = null`, set `showCameraOverlay(false)`, set `cameraError(null)`.

### 3. Handler untuk Lokasi

**Tambah:**

- `handleAmbilLokasi`: function, set `gpsLoading(true)`, panggil `navigator.geolocation.getCurrentPosition`:
  - onSuccess: `setFormLat`, `setFormLng` (rounded 6 desimal), `setGpsLoading(false)`.
  - onError: fallback `formLat = -6.2`, `formLng = 106.816666`, `setGpsLoading(false)`.
  - Jika `!navigator.geolocation`: langsung fallback tanpa loading.

### 4. Reset Form

**Di `resetForm`:**

- Tidak perlu ubah – sudah reset `formFoto`, `formPhotoFile`, `formLat`, `formLng`, `gpsLoading`.
- Tambah: panggil `handleCloseCamera()` saat reset (untuk bersihkan stream jika overlay masih terbuka).

### 5. UI – Bukti Kunjungan

**Tombol "Ambil foto bukti kunjungan":**

- Ubah `onClick` dari `handleTakePhoto` menjadi `handleOpenCamera`.
- Teks tetap: "Ambil foto bukti kunjungan", "Klik untuk membuka kamera".

**Hapus:**

- Element `<input ref={fileInputRef} type="file" ... />` sepenuhnya.

**Preview foto (setelah ada formFoto):**

- Hapus conditional `gpsLoading` dan tampilan lat/lng dari dalam card preview foto (lokasi dipindah ke section terpisah).
- Tombol "Ambil ulang foto" ubah onClick: `handleCloseCamera` (jika overlay terbuka), reset `formFoto`/`formPhotoFile`, lalu panggil `handleOpenCamera` untuk ambil ulang.

### 6. UI – Lokasi (section baru)

**Posisi:** Setelah block "Bukti Kunjungan", sebelum `</div>` penutup `space-y-4`.

**Struktur:**

- Label: "Lokasi"
- Jika `!formLat`: tombol "Ambil Lokasi" (ikon MapPin), onClick `handleAmbilLokasi`, disabled saat `gpsLoading`.
- Saat `gpsLoading`: tampil "Mengambil lokasi GPS..." (RefreshCw animate-spin).
- Setelah `formLat !== null`: tampil Latitude & Longitude (MapPin + teks), plus tombol "Ambil Ulang Lokasi" untuk reset dan panggil `handleAmbilLokasi` lagi.

**Styling:** Konsisten dengan form lain (rounded-xl, bg-[#fffbf0], border, dsb.).

### 7. UI – Camera Overlay

**Posisi:** Di dalam return, sebagai sibling dengan `showForm` modal (bisa di dalam atau di luar, yang penting `showCameraOverlay` mengontrol visibility).

**Struktur overlay:**

- `fixed inset-0 bg-black/80 z-[60]` – fullscreen overlay.
- Di tengah: `<video ref={videoRef} autoPlay playsInline muted className="max-w-full max-h-[70vh] object-contain rounded-xl" />`
- Tombol "Ambil Foto" (Capture) – panggil `handleCapturePhoto`.
- Tombol "Batal" / X – panggil `handleCloseCamera`.
- Jika `cameraError`: tampilkan pesan error dan tombol tutup.
- Di `useEffect` atau di `handleOpenCamera`: saat `showCameraOverlay` false, panggil cleanup (stop stream).

**Cleanup:** Saat unmount atau saat overlay ditutup, pastikan `getUserMedia` stream di-stop (stop all tracks).

### 8. Validasi Form

- `isFormValid`: tetap `formFoto` required. Latitude/longitude tidak dijadikan required (sesuai interface yang ada `latitude?`, `longitude?`).
- `handleSave`: tetap mengirim `latitude`, `longitude` ke `createKunjungan` jika ada (tidak wajib).

### 9. Konversi Blob ke File

Di `handleCapturePhoto`, setelah `canvas.toBlob`:

- `const file = new File([blob], 'capture.jpg', { type: 'image/jpeg' });`
- Set `formPhotoFile(file)` dan preview via `FileReader.readAsDataURL(blob)` → `setFormFoto(dataUrl)`.

---

## Implementation Checklist

1. [ ] Hapus `fileInputRef` dan tambah `showCameraOverlay`, `cameraError`, `videoRef`, `streamRef` di `DataKunjunganContent.tsx`.
2. [ ] Hapus `handleTakePhoto` dan `handleFileChange`.
3. [ ] Implementasi `handleOpenCamera`: getUserMedia, set stream ke video, set showCameraOverlay true, handle error.
4. [ ] Implementasi `handleCloseCamera`: stop stream, reset refs, set showCameraOverlay false.
5. [ ] Implementasi `handleCapturePhoto`: capture dari video ke canvas, toBlob, buat File, set formPhotoFile & formFoto, panggil handleCloseCamera.
6. [ ] Implementasi `handleAmbilLokasi`: gpsLoading true, getCurrentPosition, set formLat/formLng atau fallback, gpsLoading false.
7. [ ] Update `resetForm`: panggil `handleCloseCamera()` (dengan guard agar tidak error jika belum pernah dibuka).
8. [ ] Tambah useEffect cleanup: saat komponen unmount, panggil handleCloseCamera logic (stop stream) untuk mencegah memory leak.
9. [ ] Ubah tombol "Ambil foto bukti kunjungan" onClick ke `handleOpenCamera`; hapus element `<input type="file">`.
10. [ ] Ubah preview foto: hapus blok GPS loading & lat/lng dari dalam card foto; tombol "Ambil ulang foto" reset formFoto/formPhotoFile lalu panggil handleOpenCamera.
11. [ ] Tambah section UI "Lokasi" (label, tombol Ambil Lokasi, loading state, tampilan lat/lng, tombol Ambil Ulang Lokasi) setelah block Bukti Kunjungan.
12. [ ] Tambah Camera Overlay UI (video preview, tombol Ambil Foto, tombol Batal, tampilan cameraError) yang di-render conditional `showCameraOverlay`.
13. [ ] Verifikasi `handleSave` dan `createKunjungan` tetap menerima `formPhotoFile`, `formLat`, `formLng` seperti sebelumnya; tidak ada perubahan di `dataKunjunganService.ts`.

---

## Risks / Catatan

- **getUserMedia** memerlukan HTTPS (atau localhost) di sebagian besar browser.
- Jika user menolak izin kamera, tampilkan `cameraError` yang jelas dan tombol tutup.
- Di Safari iOS, `facingMode: 'environment'` bisa berperilaku berbeda; jika perlu, bisa pakai `{ video: true }` sebagai fallback.
- Pastikan stream selalu di-stop saat overlay ditutup atau form di-reset untuk menghindari indikator kamera terus menyala.
- `latitude`/`longitude` tetap opsional di form; backend harus handle jika null/undefined.
