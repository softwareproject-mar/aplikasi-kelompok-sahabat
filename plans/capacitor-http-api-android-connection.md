# Plan: Capacitor HTTP – Perbaikan Koneksi API di Android (Failed to fetch)

## Context

- Aplikasi Kelompok Sahabat Obor Mas (Vite + React + Capacitor) bisa konek ke backend saat dijalankan sebagai **web** (dev server), tetapi di **APK Android** selalu muncul error "Failed to fetch" saat login / panggilan API.
- User sudah menjalankan urutan: `pnpm build` di root → `cap sync` → build/run dari Android Studio. Clear/rebuild di Android Studio tidak mengubah hasil.
- Penyebab yang dianggap paling mungkin: CORS atau kebijakan WebView saat request dari WebView ke backend. Solusi yang dipilih: **pakai Capacitor HTTP plugin** agar request API di native memakai HTTP native (bypass CORS/WebView).
- Semua panggilan API masuk melalui satu titik: `src/lib/apiClient.ts` → fungsi `apiFetch(path, options)`. Service lain (authService, dataKunjunganService, dataAoService, dll.) hanya mengimpor `apiFetch`; tidak perlu diubah selama signature dan perilaku `apiFetch` tetap sama.

## Goal

- Request API dari APK Android berhasil sampai ke backend (tidak lagi "Failed to fetch").
- Perilaku web (dev/production build di browser) tetap memakai `fetch` dan tidak berubah.
- Perubahan minimal: hanya konfigurasi Capacitor + (jika perlu) refactor internal `apiClient.ts`; tidak mengubah file service lain atau signature `apiFetch`.

## Detailed Specifications

### 1. Konfigurasi Capacitor (prioritas utama)

- **File:** `capacitor.config.ts` (project root).
- **Perubahan:** Tambah properti `plugins` pada objek config dengan isi:
  - `plugins.CapacitorHttp.enabled = true`.
- **Alasan:** Dokumentasi Capacitor menyatakan bahwa bila `CapacitorHttp.enabled: true`, maka `window.fetch` dan `XMLHttpRequest` di-patch untuk memakai native HTTP. Dengan demikian, kode di `apiClient.ts` yang memanggil `fetch(url, options)` akan otomatis menggunakan native HTTP di Android/iOS tanpa mengubah satu baris pun di `apiClient.ts`.
- **Bentuk akhir config (struktur):**
  - `CapacitorConfig` tetap dengan `appId`, `appName`, `webDir`.
  - Tambah: `plugins: { CapacitorHttp: { enabled: true } }`.

### 2. Refactor apiClient.ts (hanya jika opsi 1 tidak menyelesaikan masalah)

Jika setelah mengaktifkan plugin dan rebuild/sync APK masih "Failed to fetch", lakukan jalur eksplisit: di lingkungan native (bukan web), panggil `CapacitorHttp` langsung dari dalam `apiFetch`, bukan mengandalkan patch `fetch`.

- **File:** `src/lib/apiClient.ts`.
- **Import tambahan:** `Capacitor` dan `CapacitorHttp` dari `@capacitor/core`. Deteksi platform dengan `Capacitor.getPlatform()` (nilai `'web'` = tetap pakai fetch; `'android'` / `'ios'` = pakai CapacitorHttp).
- **Interface:** `ApiRequestOptions` dan signature `apiFetch<T>(path, options): Promise<T>` **tidak berubah**. Pemanggil tidak perlu diubah.
- **Alur di dalam `apiFetch`:**
  - Hitung `url` seperti sekarang (base URL + path).
  - Jika `Capacitor.getPlatform() === 'web'`: jalankan blok kode **existing** (fetch, headers, auth, response handling, 401 clear token, error mapping, return JSON/text). Tidak ada perubahan logika.
  - Jika platform bukan web:
    - Bangun objek options untuk CapacitorHttp: `url`, `method` (dari `options.method` atau `'GET'`), `headers` (object plain: konversi dari Headers/Record; wajib set `Accept: application/json`; jika ada body dan bukan FormData set `Content-Type: application/json`), `data` (hanya untuk method yang punya body: parse `options.body` jika string JSON, atau serahkan sebagai object jika sudah object; untuk FormData tidak didukung oleh Capacitor Http standar – jika ada pemanggil dengan FormData di native, bisa fallback ke fetch atau handle khusus nanti).
    - Jika `options.auth === true`: baca `window.localStorage.getItem('auth_token')` dan set header `Authorization: Bearer <token>`.
    - Panggil `CapacitorHttp.request({ url, method, headers, data })`.
    - Response dari Capacitor Http: `HttpResponse` dengan bentuk `{ status, data, headers }`. `data` bisa sudah berupa object (JSON) atau string.
    - Map ke perilaku yang sama seperti fetch:
      - Jika `status === 401`: `window.localStorage.removeItem('auth_token')`.
      - Jika `status` tidak ok (mis. < 200 atau >= 300): lempar Error dengan `status`, `body`/message dari `data` (sesuai format error yang dipakai pemanggil).
      - Jika ok: return `data` as T (jika response JSON); untuk non-JSON return `data` as string as T.
    - Pada throw/error dari `CapacitorHttp.request` (network error): lempar error dengan pesan "Tidak dapat terhubung ke server..." dan `status: 0`, sama seperti blok catch "Failed to fetch" saat ini.
- **Catatan:** Pemanggil saat ini memakai `body` JSON (object di-`JSON.stringify` oleh fetch) atau tanpa body. Tidak ada pemanggil yang mengirim FormData ke `apiFetch` yang kritis untuk login; jika ada FormData di satu dua tempat, bisa di fase ini tetap pakai fetch untuk web dan untuk native dengan FormData bisa fallback ke fetch atau ditangani nanti (disebut di Risks).

### 3. File yang tidak diubah

- Semua file di `src/services/*` (authService, dataKunjunganService, dataPengelolaService, dataTrsService, dataPenghasilanService, sekretarisKsService, ketuaKsService, dataJlhKeluargaService, dataLoService, dataAoService, kelSahService, anggotaService, activityLogService).
- `vite.config.ts`, `package.json` (kecuali nanti ada kebutuhan tambah dependency; untuk Capacitor Http tidak perlu, sudah ada di `@capacitor/core`).
- Backend (Laravel) dan CORS tetap seperti sekarang.

### 4. Verifikasi

- Setelah perubahan: dari root project jalankan `pnpm build`, lalu `cap sync`, lalu buka folder `android` di Android Studio dan build/run di emulator atau device.
- Uji: login dengan kredensial valid (mis. admin@test.com). Harapan: tidak ada "Failed to fetch"; request berhasil dan UI masuk ke post-login.
- Uji web: `pnpm dev` atau serve hasil `pnpm build`, login dari browser – harus tetap berhasil (fetch seperti biasa).

## Implementation Checklist

1. Buka file `capacitor.config.ts` di root project Kelompok Sahabat Obor Mas.
2. Di dalam objek config, tambahkan properti `plugins` dengan nilai `{ CapacitorHttp: { enabled: true } }`, sehingga config memiliki `appId`, `appName`, `webDir`, dan `plugins`.
3. Simpan file, lalu jalankan di root project: `pnpm build`.
4. Jalankan: `pnpm run cap:sync` (atau `npx cap sync`).
5. Buka project Android: buka folder `android` di Android Studio, lalu lakukan build dan run aplikasi di emulator atau device.
6. Di aplikasi, uji alur login (email + password, tombol MASUK). Verifikasi bahwa "Failed to fetch" tidak muncul dan login berhasil.
7. Verifikasi web: jalankan `pnpm dev`, buka di browser, uji login – harus tetap berhasil.
8. **(Hanya jika setelah langkah 1–7 APK masih "Failed to fetch")** Refactor `src/lib/apiClient.ts`: tambah import `Capacitor` dan `CapacitorHttp` dari `@capacitor/core`; di awal badan fungsi `apiFetch`, jika `Capacitor.getPlatform() !== 'web'`, gunakan branch yang memanggil `CapacitorHttp.request` dengan url/method/headers/data yang diturunkan dari `path` dan `options`, lalu map response ke perilaku yang sama (401 clear token, error throw, return data); untuk `Capacitor.getPlatform() === 'web'` pertahankan seluruh kode fetch existing tanpa perubahan.
9. **(Hanya jika langkah 8 dilakukan)** Untuk branch native di apiClient: pastikan `options.body` yang berupa string JSON di-parse atau dikirim sebagai `data` (object) ke CapacitorHttp; set header `Authorization` bila `options.auth === true`; handle network exception dan lempar error dengan `status: 0` dan pesan "Tidak dapat terhubung ke server...".
10. **(Hanya jika langkah 8 dilakukan)** Build ulang (`pnpm build`), `cap sync`, lalu build/run APK lagi dan uji login. Uji juga web sekali lagi.

## Risks / Catatan

- **Patch fetch:** Bergantung pada perilaku patch Capacitor. Jika patch tidak aktif di lingkungan tertentu (mis. versi WebView atau build), langkah 8–10 menyediakan fallback eksplisit dengan CapacitorHttp.
- **FormData:** Jika ada pemanggil `apiFetch` dengan `body` berupa `FormData`, di branch native (CapacitorHttp) tidak bisa mengirim FormData dengan cara yang sama; Capacitor Http menerima `data` sebagai object. Jika tidak ada pemanggil FormData untuk flow login/utama, bisa diabaikan; jika ada, bisa fallback ke fetch untuk request itu saja atau handle khusus.
- **Urutan build:** Setiap kali mengubah `capacitor.config.ts` atau kode web, ulangi `pnpm build` → `cap sync` → build di Android Studio agar perubahan terbawa ke APK.
- **Backend harus reachable:** HP/emulator harus bisa akses `VITE_API_BASE_URL` (mis. http://103.253.212.105/obormas/api). Jika jaringan atau firewall memblokir, "Failed to fetch" bisa tetap muncul; pastikan device punya akses ke server.
