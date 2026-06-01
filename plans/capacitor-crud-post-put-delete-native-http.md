# Plan: Perbaikan CRUD (POST / PUT / DELETE) di APK & iOS Capacitor

## Context

- Aplikasi **Kelompok Sahabat Obor Mas** (Vite + React + Capacitor 8): di **browser** CRUD berjalan; di **APK Android dan app iOS** operasi **baca (GET)** berjalan, sedangkan **tulis** (**POST**, **PUT**, **DELETE**) di semua modul yang memakai `apiFetch` tidak memberi hasil yang benar (data tidak tersimpan / tidak ada feedback sukses).
- Semua service (`dataAoService`, `dataLoService`, `authService`, `dataKunjunganService`, dll.) memanggil satu titik: **`src/lib/apiClient.ts`** → `apiFetch`.
- Saat ini `capacitor.config.ts` mengaktifkan **`CapacitorHttp: { enabled: true }`**, sehingga `window.fetch` di-patch ke native HTTP. Di lapangan, perilaku patch untuk **method selain GET** sering bermasalah; **GET** tetap terlihat normal.
- API production memakai **HTTP** (bukan HTTPS), contoh host di `.env`: `http://103.253.212.105/obormas/api`. **iOS** memblokir HTTP secara default (**App Transport Security**) kecuali ada pengecualian di `Info.plist`. **Android** sudah memakai `network_security_config` dengan cleartext diizinkan.
- Rencana lama (`plans/capacitor-http-api-android-connection.md`) mengaktifkan patch untuk mengatasi "Failed to fetch"; kondisi sekarang menunjukkan perlu **strategi baru**: **nonaktifkan patch** dan **jalankan request native secara eksplisit** lewat `CapacitorHttp.request` untuk request non-FormData, sambil mempertahankan `fetch` untuk **FormData** (Data Kunjungan) di native setelah ATS + cleartext memadai.

## Goal

- **POST**, **PUT**, dan **DELETE** (serta **GET** tetap stabil) berfungsi di **Android** dan **iOS** setelah build Capacitor, selaras dengan perilaku web.
- **Tidak mengubah** signature publik `apiFetch` dan tidak mengubah file di `src/services/*` (kecuali jika nanti ditemukan edge case terisolasi; default: tidak).
- **Web** (`Capacitor.getPlatform() === 'web'`): tetap memakai implementasi `fetch` yang ada sekarang tanpa regresi.

## Detailed Specifications

### 1. Nonaktifkan patch `fetch` CapacitorHttp

- **File:** `capacitor.config.ts` (root project UI).
- **Perubahan:** Set `plugins.CapacitorHttp.enabled` menjadi **`false`** (bukan `true`).
- **Alasan:** Menghindari bug / inkonsistensi patch `fetch` untuk **POST / PUT / DELETE**; pemanggilan eksplisit `CapacitorHttp.request` tetap tersedia walau patch mati.

### 2. iOS – App Transport Security untuk HTTP ke API

- **File:** `ios/App/App/Info.plist`.
- **Perubahan:** Tambahkan dictionary **`NSAppTransportSecurity`** di dalam root `<dict>`, berisi:
  - **`NSExceptionDomains`** → key domain **`103.253.212.105`** (sesuai host API saat ini di `.env`; jika nanti API pindah ke hostname lain, key ini harus disesuaikan manual atau diganti strategi HTTPS).
  - Di bawah key tersebut: **`NSIncludesSubdomains`** = `true`, **`NSTemporaryExceptionAllowsInsecureHTTPLoads`** = `true`.
- **Alasan:** Tanpa ini, request **HTTP** dari app iOS (termasuk lewat WebView `fetch` untuk FormData) dapat diblokir oleh sistem.

### 3. Refactor `apiFetch` – cabang Web vs Native

- **File:** `src/lib/apiClient.ts`.
- **Import tambahan:** `Capacitor` dan `CapacitorHttp` dari `@capacitor/core`.
- **Signature:** `export async function apiFetch<T>(path, options): Promise<T>` dan interface `ApiRequestOptions` **tetap sama** seperti sekarang.
- **Alur:**
  1. Hitung `url` seperti sekarang: gabungan `API_BASE_URL` (trim trailing slash) + `path` (trim leading slash).
  2. Jika **`Capacitor.getPlatform() === 'web'`** → jalankan **seluruh** logika existing `fetch` (headers, `auth`, body, catch network, 401, `response.ok`, JSON/text) **tanpa perubahan perilaku**.
  3. Jika **bukan web** (Android / iOS):
     - Jika **`options.body instanceof FormData`** → gunakan **`fetch(url, { ... })`** dengan opsi yang sama seperti cabang web (method, headers tanpa memaksa `Content-Type` untuk FormData, `auth` Bearer, `mode: 'cors'` atau default yang dipakai sekarang). Ini mengandalkan WebView + ATS (iOS) + cleartext (Android) sudah benar.
     - Jika **bukan FormData** → gunakan **`CapacitorHttp.request`** dengan:
       - `url`: string penuh seperti di atas.
       - `method`: `options.method ?? 'GET'`.
       - `headers`: object plain; salin dari `Headers` yang dibangun seperti di cabang web (`Accept`, `Content-Type: application/json` jika ada body string JSON, `Authorization` jika `options.auth === true` dan token ada).
       - `data`: untuk method yang punya body dan `body` bertipe string (JSON): parse ke object dengan `JSON.parse` lalu kirim sebagai object **atau** kirim sebagai string sesuai perilaku yang teruji di Capacitor 8 untuk Laravel JSON API (pilih satu yang konsisten dengan dokumentasi plugin: **object** untuk JSON body umumnya didukung); jika body `undefined`/kosong, jangan set `data` atau set sesuai kontrak plugin untuk GET.
     - Map **`HttpResponse`** ke perilaku yang sama seperti cabang `fetch`:
       - `status === 401` → `window.localStorage.removeItem('auth_token')`.
       - `status` tidak 2xx → bangun `Error` dengan `status` dan `body` dari `response.data` (struktur error Laravel sama seperti cabang fetch).
       - Sukses: jika response JSON, return `response.data` sebagai `T` (perhatikan: Laravel kadang membungkus `{ data: ... }`; perilaku harus **identik** dengan `await response.json()` setelah fetch — yaitu return full parsed body seperti sekarang).
     - **Network error** dari `CapacitorHttp.request` → lempar error dengan pesan yang sama seperti catch `Failed to fetch` (`status: 0`, pesan bahasa Indonesia yang sudah dipakai).
- **Catatan implementasi:** Pastikan penanganan **Content-Type** response (JSON vs text) selaras dengan cabang existing (mis. cek header atau coba parse JSON dari `response.data` jika tipe sudah object).

### 4. Android – tidak mengubah manifest kecuali regresi

- **File:** `android/app/src/main/AndroidManifest.xml` dan `android/app/src/main/res/xml/network_security_config.xml`.
- **Perubahan:** **Tidak wajib** di plan ini (sudah ada `INTERNET` + `networkSecurityConfig` + cleartext). Jika setelah uji release build ada perbedaan perilaku debug vs release, dokumentasikan di Risks dan tangani sebagai follow-up.

### 5. Build & sync

- Setelah perubahan TS/plist/config: dari root UI jalankan **`npm run build`** (atau `pnpm build` sesuai proyek), lalu **`npx cap sync`** (atau `pnpm cap:sync`).
- Rebuild APK di Android Studio dan archive/run di Xcode untuk iOS.

### 6. Verifikasi manual (acceptance)

- **Android:** Login → di modul **Data AO**: tambah, ubah, hapus → data berubah di server / list refresh.
- **iOS:** sama seperti Android.
- **Web:** `npm run dev` → modul yang sama → CRUD tetap jalan.
- **Data Kunjungan:** simpan dengan foto (FormData) di Android & iOS sekali sebagai smoke test.

## Implementation Checklist

1. Edit `capacitor.config.ts`: set `plugins.CapacitorHttp.enabled` ke **`false`**; simpan file.
2. Edit `ios/App/App/Info.plist`: tambahkan `NSAppTransportSecurity` → `NSExceptionDomains` → key **`103.253.212.105`** dengan `NSIncludesSubdomains` true dan `NSTemporaryExceptionAllowsInsecureHTTPLoads` true; simpan file.
3. Edit `src/lib/apiClient.ts`: tambahkan import `Capacitor` dan `CapacitorHttp` dari `@capacitor/core`.
4. Di `apiFetch`, setelah perhitungan `url` dan sebelum `fetch`, tambahkan cabang: jika `Capacitor.getPlatform() === 'web'`, lanjutkan ke kode `fetch` existing tanpa mengubah perilaku.
5. Di `apiFetch`, untuk platform bukan `web` dan `options.body instanceof FormData`: panggil `fetch` dengan argument yang setara dengan cabang web (method, headers dari builder yang sama, body FormData, auth Bearer); tangani response dengan logika yang sama seperti cabang web (401, !ok, JSON/text return).
6. Di `apiFetch`, untuk platform bukan `web` dan body bukan FormData: bangun object `headers` plain untuk `CapacitorHttp.request` (Accept, Content-Type jika JSON body, Authorization jika `options.auth`).
7. Di langkah 6, set `method` dari `options.method ?? 'GET'`; set `data` untuk body JSON string dengan parse ke object atau kirim sesuai kontrak yang menghasilkan body JSON valid di server Laravel.
8. Panggil `CapacitorHttp.request` dengan opsi di atas; map `status` dan `data` ke perilaku 401, throw error, dan return `T` identik dengan cabang `fetch` untuk response sukses dan error.
9. Bungkus panggilan `CapacitorHttp.request` dengan try/catch; pada kegagalan jaringan, lempar error dengan `status: 0` dan pesan yang sama seperti catch "Failed to fetch" pada cabang web.
10. Jalankan `npm run build` (atau `pnpm build`) di root project UI.
11. Jalankan `npx cap sync` (atau `pnpm cap:sync`).
12. Build dan install APK di perangkat Android; uji POST/PUT/DELETE minimal pada **Data AO** dan satu modul lain.
13. Build dan jalankan di perangkat/simulator iOS; uji POST/PUT/DELETE yang sama.
14. Jalankan web (`npm run dev`); uji CRUD singkat memastikan tidak ada regresi.
15. Uji **Data Kunjungan** simpan (FormData) di Android dan iOS sekali.

## Risks / Catatan

- **Host API berubah:** Pengecualian ATS di `Info.plist` memakai IP literal; jika `VITE_API_BASE_URL` berganti host, **Info.plist harus diperbarui** atau beralih ke **HTTPS** (disarankan jangka panjang).
- **Perbedaan parse response:** `CapacitorHttp` mengembalikan `data` yang mungkin sudah object; pastikan tidak double-unwrap sehingga service yang mengharapkan bentuk Laravel `{ data: ... }` tetap konsisten.
- **Jika FormData masih gagal di native:** Pertimbangkan follow-up khusus (mis. upload file lewat `CapacitorHttp` dengan `dataType` / base64 sesuai dokumentasi) tanpa mengubah kontrak `apiFetch` publik.
- Plan ini **menggantikan** ketergantungan pada patch `fetch` untuk mutasi; tetap sinkronkan dengan dokumentasi internal lama di `plans/capacitor-http-api-android-connection.md` bahwa strategi aktif sekarang adalah **enabled: false + request eksplisit**.
