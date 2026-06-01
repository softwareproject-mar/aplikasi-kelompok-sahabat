# Plan: Integrasi Backend Laravel ke Frontend React Kelompok Sahabat Obor Mas

## Context
- Backend utama berada di `C:\laragon\www\backend-app` (Laravel API) dan saat ini sudah dipakai oleh aplikasi Flutter.
- Endpoint utama didefinisikan di `routes/api.php` dan meliputi modul: autentikasi, activity log, anggota, kel-sah, data-lo, data-ao, data-jlh-keluarga, data-pengelola, ketua-ks, sekretaris-ks, data-penghasilan, data-trs, dan data-kunjungan.
- Project `C:\Users\galih\Documents\ui\Kelompok Sahabat Obor Mas\Kelompok Sahabat Obor Mas` adalah aplikasi React + Vite + Capacitor dengan beberapa komponen yang sudah mencerminkan fitur Flutter (login, register, reset password, profile, dashboard, data anggota, data AO/LO, kelompok sahabat, data kunjungan, dll).
- Tujuan: frontend React harus menggunakan backend Laravel yang sama seperti Flutter, mengikuti modul yang dipakai di Flutter, dengan pengecualian modul `data-kunjungan` dan modul backend lain yang memang tidak dipakai oleh Flutter.

## Goal
- Menghubungkan frontend React Kelompok Sahabat Obor Mas ke backend Laravel yang sama dengan Flutter menggunakan kontrak API yang konsisten.
- Mengimplementasikan semua modul yang dipakai Flutter (auth, profile, dan modul data terkait) di frontend React, kecuali modul `data-kunjungan` dan modul yang tidak dipakai Flutter.
- Menyiapkan struktur kode yang rapi untuk pemanggilan API (service layer), state autentikasi, dan proteksi route di React.

## Detailed Specifications

### 1. Konfigurasi dasar API client di React
- **File baru**: `src/lib/apiClient.ts`
  - Menyediakan instance HTTP client (misalnya berbasis `fetch` wrapper atau `axios` jika akan ditambahkan) dengan:
    - `baseURL` diambil dari environment (misalnya `import.meta.env.VITE_API_BASE_URL`).
    - Penambahan header default seperti `Accept: application/json`.
    - Interceptor sederhana (atau wrapper) untuk otomatis menambahkan header Authorization Bearer/token jika user sudah login.
    - Penanganan global untuk response 401 (unauthorized) untuk mengarahkan user ke halaman login.
- **File env**:
  - Tambah/konfirmasi konfigurasi environment Vite:
    - `VITE_API_BASE_URL` mengarah ke endpoint API Laravel yang sama yang dipakai Flutter (URL yang sama dengan `API_BASE_URL` di Flutter).

### 2. Lapisan service untuk tiap modul backend (kecuali data-kunjungan dan modul yang tidak dipakai)
- **Folder baru**: `src/services/`
  - **File**: `src/services/authService.ts`
    - Fungsi:
      - `login(payload)` → POST `/auth/login`
      - `register(payload)` → POST `/auth/register`
      - `requestOtp(payload)` → POST `/auth/request-otp`
      - `forgotPassword(payload)` → POST `/auth/forgot-password`
      - `verifyResetOtp(payload)` → POST `/auth/verify-reset-otp`
      - `resetPassword(payload)` → POST `/auth/reset-password`
      - `logout()` → POST `/auth/logout`
      - `me()` → GET `/auth/me`
    - Payload dan struktur response diusahakan meniru persis cara Flutter berinteraksi dengan API.
  - **File**: `src/services/activityLogService.ts`
    - Fungsi:
      - `getActivityLogs(params?)` → GET `/activity-logs`
      - `getActivityLogById(id)` → GET `/activity-logs/{id}`
  - **File**: `src/services/anggotaService.ts`
    - Fungsi dasar CRUD pada resource `/anggota` (index, show, store, update, destroy).
    - Fungsi tambahan untuk import anggota Firebird:
      - `getImportList(params?)` → GET `import-anggota-firebird`
      - `previewImport(noAgt)` → GET `import-anggota-firebird/{noAgt}`
      - `importFromFirebird(payload)` → POST `import-anggota-firebird`
  - **File**: `src/services/kelSahService.ts`
    - Fungsi CRUD ke `/kel-sah`.
  - **File**: `src/services/dataLoService.ts`
    - Fungsi CRUD ke `/data-lo`.
  - **File**: `src/services/dataAoService.ts`
    - Fungsi CRUD ke `/data-ao`.
  - **File**: `src/services/dataJlhKeluargaService.ts`
    - Fungsi CRUD ke `/data-jlh-keluarga`.
  - **File**: `src/services/dataPengelolaService.ts`
    - Fungsi CRUD ke `/data-pengelola`.
  - **File**: `src/services/ketuaKsService.ts`
    - Fungsi CRUD ke `/ketua-ks`.
  - **File**: `src/services/sekretarisKsService.ts`
    - Fungsi CRUD ke `/sekretaris-ks`.
  - **File**: `src/services/dataPenghasilanService.ts`
    - Fungsi CRUD ke `/data-penghasilan`.
  - **File**: `src/services/dataTrsService.ts`
    - Fungsi:
      - `getDataTrsList(params?)` → GET `/data-trs`
      - `getDataTrsDetail(id)` → GET `/data-trs/{id}`
  - **Catatan khusus**:
    - Tidak membuat `dataKunjunganService` pada tahap ini (resource `/data-kunjungan` sengaja di-skip).
    - Jika ada modul di Laravel yang benar-benar tidak dipakai di Flutter, tidak dibuatkan service di React.

#### 2.a. Spesifikasi khusus service Data AO & Data LO (mengganti mock)
- **Data AO (`/data-ao`)**
  - Endpoint backend (lihat `routes/api.php` dan `DataAoController`):
    - `GET /data-ao` → list (paginated, menerima query `per_page`, `ID_AO`, `NO_AGT`, `search`).
    - `GET /data-ao/{id}` → detail satu record AO.
    - `POST /data-ao` → create AO baru (menggunakan `StoreDataAoRequest` dan service `create()`).
    - `PUT/PATCH /data-ao/{id}` → update AO (menggunakan `UpdateDataAoRequest` dan service `update()`).
    - `DELETE /data-ao/{id}` → hapus AO.
  - **Kontrak minimal di frontend React:**
    - `dataAoService.getList(params)` → wrap `GET /data-ao` dan mengembalikan struktur yang siap dipakai tabel pada `AODataScreen` (termasuk handling pagination jika diperlukan).
    - `dataAoService.getById(id)` → wrap `GET /data-ao/{id}`.
    - `dataAoService.create(payload)` → wrap `POST /data-ao`.
    - `dataAoService.update(id, payload)` → wrap `PUT /data-ao/{id}`.
    - `dataAoService.delete(id)` → wrap `DELETE /data-ao/{id}`.
    - Mapping field antara response Laravel (`DataAoResource`) dan interface TypeScript di `AODataScreen` (`id`, `idAO`, `noAnggota`, `nama`, `status`, `tanggalStatus`) dikerjakan di level service agar komponen tetap sederhana.

- **Data LO (`/data-lo`)**
  - Endpoint backend (lihat `routes/api.php` dan `DataLoController`):
    - `GET /data-lo` → list (paginated, menerima query `per_page`, `ID_LO`, `NO_AGT`, `search`).
    - `GET /data-lo/{id}` → detail satu record LO.
    - `POST /data-lo` → create LO baru (`StoreDataLoRequest` + service `create()`).
    - `PUT/PATCH /data-lo/{id}` → update LO (`UpdateDataLoRequest` + service `update()`).
    - `DELETE /data-lo/{id}` → hapus LO.
  - **Kontrak minimal di frontend React:**
    - `dataLoService.getList(params)` → wrap `GET /data-lo` dan mengembalikan struktur yang siap dipakai tabel pada `LODataScreen`.
    - `dataLoService.getById(id)` → wrap `GET /data-lo/{id}`.
    - `dataLoService.create(payload)` → wrap `POST /data-lo`.
    - `dataLoService.update(id, payload)` → wrap `PUT /data-lo/{id}`.
    - `dataLoService.delete(id)` → wrap `DELETE /data-lo/{id}`.
    - Mapping field antara response Laravel (`DataLoResource`) dan interface TypeScript di `LODataScreen` (`id`, `idLO`, `noAnggota`, `idTP`, `nama`, `status`, `tanggalStatus`) dikerjakan di level service.

### 3. State management untuk autentikasi dan user profile
- **Folder baru**: `src/state/` (atau `src/store/` sesuai preferensi naming project).
  - **File**: `src/state/authStore.tsx`
    - Implementasi menggunakan React Context + hook, atau state manager ringan sesuai style project.
    - Menyimpan:
      - `user` (hasil dari `/auth/me`).
      - `token` (jika pola backend menggunakan token Bearer/Sanctum).
      - `isAuthenticated`.
    - Menyediakan fungsi:
      - `login(credentials)` → call `authService.login`, simpan token, panggil `me`, update state.
      - `logout()` → call `authService.logout`, clear token + state.
      - `refreshUser()` → call `authService.me` untuk sinkronisasi data user.
    - Menyimpan token secara aman (misalnya `localStorage` biasa terlebih dahulu, dengan catatan ke depan bisa dipertimbangkan strategi yang lebih aman bila diperlukan).
  - **File**: `src/state/AuthProvider.tsx`
    - Komponen provider yang membungkus root aplikasi (misalnya di `src/main.tsx` atau entry lain) untuk menyediakan context auth ke semua screen.

### 4. Proteksi route dan integrasi dengan komponen React yang sudah ada
- **File routing utama** (misalnya jika belum ada, buat):
  - `src/app/router.tsx` atau `src/app/AppRoutes.tsx`
    - Menggunakan `react-router` (sudah ada di dependencies) untuk definisi route:
      - Public routes: `WelcomeSplashScreen`, `LoginScreen` / `LoginFormScreen`, `RegisterScreen`, `ForgotPasswordScreen`, `ResetPasswordScreen`, `CreateNewPasswordScreen`, `PasswordResetSuccessScreen`.
      - Protected routes (hanya jika `isAuthenticated === true`): `MainDashboard`, `HomeContent`, `ProfileScreen`, `MemberDataScreen`, `AODataScreen`, `LODataScreen`, `KelompokSahabatScreen`, screen data lain yang sesuai modul backend.
    - Buat komponen `ProtectedRoute`:
      - Mengecek state auth dari `AuthProvider`.
      - Jika tidak login → redirect ke halaman login.
- **Integrasi service dengan komponen**:
  - `LoginScreen` / `LoginFormScreen`:
    - Menggunakan `authStore.login` untuk submit form, bukan melakukan request langsung.
  - `RegisterScreen`, `ForgotPasswordScreen`, `ResetPasswordScreen`, `CreateNewPasswordScreen`:
    - Menggunakan fungsi yang disediakan `authService` via hooks/helper agar pola request konsisten dengan Flutter.
  - `ProfileScreen`:
    - Menggunakan `authStore.user` dan bila perlu `authService.me()` untuk refresh data.
  - Screen data (anggota, AO, LO, kel-sah, dst):
    - Menggunakan service masing-masing (`anggotaService`, `dataAoService`, `dataLoService`, dll) untuk mengambil list, detail, create/update/delete sesuai modul Flutter.
  - `RiwayatAktivitasContent`:
    - Menggunakan `activityLogService` untuk menarik data aktivitas berdasarkan user yang login.

### 5. Perlakuan khusus modul Data Kunjungan
- Komponen `DataKunjunganContent` sudah ada di `src/app/components/DataKunjunganContent.tsx`.
- Pada tahap ini:
  - **Tidak** menghubungkan komponen tersebut dengan `DataKunjunganController` (`/data-kunjungan`).
  - Opsi UX:
    - a) Komponen tidak digunakan sama sekali dalam routing (tidak ada menu/link ke sana).
    - b) Jika tetap ingin muncul di UI:
      - Hanya tampilkan placeholder “Belum tersedia di versi ini / Coming soon”.
      - Tidak ada panggilan API yang menyentuh `/data-kunjungan`.

### 6. Penyesuaian di backend bila diperlukan (minimal, non-breaking)
- Backend tetap sebagai sumber kebenaran utama untuk kontrak API.
- Hanya perubahan ringan yang diperbolehkan pada tahap ini, misalnya:
  - Menambahkan dokumentasi singkat (komentar) di `routes/api.php` untuk menandai endpoint yang dipakai Flutter dan React.
  - Jika sangat diperlukan, menambah helper endpoint yang tidak mengubah perilaku existing endpoint yang sudah dipakai Flutter.
- Tidak mengubah nama endpoint atau struktur payload yang sudah digunakan Flutter, kecuali dengan rencana migrasi yang jelas (di luar scope plan ini).

## Implementation Checklist
1. [Konfirmasi base URL] Identifikasi dan catat `API_BASE_URL` yang digunakan oleh Flutter untuk mengakses Laravel backend (misalnya dari file konfigurasi Flutter).
2. [Konfigurasi environment React] Tambahkan `VITE_API_BASE_URL` di file environment Vite (misalnya `.env` atau `.env.local`) pada project Kelompok Sahabat Obor Mas, diset sama dengan `API_BASE_URL` Flutter.
3. [Buat apiClient] Buat file `src/lib/apiClient.ts` yang men-setup HTTP client dengan `baseURL` dari `VITE_API_BASE_URL`, header default JSON, dan mekanisme penyisipan token Authorization jika tersedia.
4. [Tangani error global] Di `apiClient.ts`, tambahkan penanganan response umum: jika status 401, trigger mekanisme logout/redirect ke login (tanpa mengimplementasikan UI baru).
5. [Buat authService] Buat file `src/services/authService.ts` dengan fungsi `login`, `register`, `requestOtp`, `forgotPassword`, `verifyResetOtp`, `resetPassword`, `logout`, dan `me` yang memanggil endpoint sesuai di `routes/api.php`.
6. [Buat activityLogService] Buat file `src/services/activityLogService.ts` dengan fungsi untuk mengambil list dan detail activity-logs.
7. [Buat anggotaService] Buat file `src/services/anggotaService.ts` dengan fungsi CRUD anggota dan operasi import Firebird (`index`, `show`, `store`, `update`, `destroy`, `getImportList`, `previewImport`, `importFromFirebird`).
8. [Buat service data LO/AO] Buat `src/services/dataLoService.ts` dan `src/services/dataAoService.ts` dengan fungsi CRUD ke `/data-lo` dan `/data-ao`.
9. [Buat service data jlh keluarga dan pengelola] Buat `src/services/dataJlhKeluargaService.ts` dan `src/services/dataPengelolaService.ts` untuk resource `/data-jlh-keluarga` dan `/data-pengelola`.
10. [Buat service ketua & sekretaris KS] Buat `src/services/ketuaKsService.ts` dan `src/services/sekretarisKsService.ts` untuk resource `/ketua-ks` dan `/sekretaris-ks`.
11. [Buat service data penghasilan & TRS] Buat `src/services/dataPenghasilanService.ts` dan `src/services/dataTrsService.ts` untuk resource `/data-penghasilan` dan `/data-trs` (read-only sesuai route).
12. [Siapkan state auth] Buat folder `src/state/` dan file `src/state/authStore.tsx` yang mengelola state `user`, `token`, dan `isAuthenticated`, serta fungsi `login`, `logout`, dan `refreshUser`.
13. [Buat AuthProvider] Buat `src/state/AuthProvider.tsx` yang membungkus aplikasi dan menyediakan context auth ke semua komponen.
14. [Integrasi AuthProvider] Update entry point React (misalnya `src/main.tsx` atau file root lain) untuk membungkus app dengan `AuthProvider`.
15. [Definisikan routing] Buat/rapikan file routing (misalnya `src/app/router.tsx` atau `AppRoutes.tsx`) yang mendefinisikan public dan protected routes menggunakan `react-router`.
16. [Implement ProtectedRoute] Tambahkan komponen `ProtectedRoute` yang membaca state auth dan mengarahkan user ke login jika belum terautentikasi.
17. [Hubungkan LoginScreen] Integrasikan `LoginScreen` / `LoginFormScreen` dengan `authStore.login` sehingga login React menggunakan endpoint Laravel yang sama dengan Flutter.
18. [Hubungkan screen auth lain] Integrasikan `RegisterScreen`, `ForgotPasswordScreen`, `ResetPasswordScreen`, `CreateNewPasswordScreen`, dan `PasswordResetSuccessScreen` dengan fungsi di `authService`.
19. [Hubungkan ProfileScreen] Integrasikan `ProfileScreen` dengan `authStore.user` dan `authService.me()` untuk memuat data profil dari backend Laravel.
20. [Hubungkan screen anggota] Integrasikan `MemberDataScreen` dengan `anggotaService` untuk operasi list/detail (dan jika sesuai dengan Flutter, tambah create/update/delete).
21. [Hubungkan screen AO/LO] Integrasikan `AODataScreen` dan `LODataScreen` dengan `dataAoService` dan `dataLoService`.
22. [Hubungkan screen Kelompok Sahabat] Integrasikan `KelompokSahabatScreen` dengan `kelSahService`.
23. [Hubungkan Riwayat Aktivitas] Integrasikan `RiwayatAktivitasContent` dengan `activityLogService` untuk memuat log aktivitas user yang login.
24. [Perlakuan Data Kunjungan] Pastikan `DataKunjunganContent` tidak melakukan request ke `/data-kunjungan` dan tentukan apakah komponen ini disembunyikan dari routing/menu atau hanya menampilkan placeholder “Belum tersedia”.
25. [Audit modul non-Flutter] Identifikasi modul di Laravel yang tidak dipakai Flutter dan pastikan tidak dibuatkan screen/service di React pada tahap ini.
26. [Catatan di backend] Tambahkan komentar/dokumentasi ringan di `routes/api.php` yang menandai endpoint mana yang dipakai oleh Flutter dan juga oleh React, tanpa mengubah kontrak API.
27. [Smoke test React] Lakukan pengujian dasar: login, akses dashboard, buka beberapa modul data (anggota, AO, LO, kel-sah, dll) dan pastikan respons backend sesuai dengan ekspektasi Flutter.
28. [Review konsistensi] Bandingkan perilaku utama antara Flutter dan React (untuk modul yang sama) untuk memastikan kedua frontend benar-benar menggunakan backend dengan cara yang konsisten.

29. [Hapus mock AO di frontend] Di `src/app/components/AODataScreen.tsx`, hilangkan penggunaan `mockAOData` dan `mockAnggotaSearch` sebagai sumber data:
    - Ubah `useState<AOData[]>(mockAOData)` menjadi state yang diisi dari hasil `dataAoService.getList()` saat komponen di-mount (misalnya melalui efek).
    - Pastikan semua operasi tambah/ubah/hapus tidak lagi langsung memodifikasi array lokal, tetapi:
      - Memanggil `dataAoService.create`, `dataAoService.update`, dan `dataAoService.delete`.
      - Setelah operasi berhasil, refresh list AO melalui pemanggilan ulang `getList` atau update state berdasarkan response service.
    - Untuk autocomplete `No Anggota`, ganti `mockAnggotaSearch` dengan data real dari backend (misalnya melalui `anggotaService` atau endpoint khusus import Firebird) sesuai pola yang dipakai Flutter.

30. [Hapus mock LO di frontend] Di `src/app/components/LODataScreen.tsx`, hilangkan penggunaan `mockLOData` dan `mockAnggotaSearch`:
    - Ubah `useState<LOData[]>(mockLOData)` menjadi state yang diisi dari `dataLoService.getList()` saat komponen di-mount.
    - Pastikan `handleAddLO`, `handleEditLO`, dan `handleDeleteLO` memanggil `dataLoService.create/update/delete` alih-alih hanya mengubah array lokal.
    - Setelah operasi berhasil, refresh list LO dari backend agar tampilan selalu sinkron dengan database Laravel.
    - Ganti sumber data autocomplete `No Anggota` menjadi permintaan real ke backend (menggunakan `anggotaService` atau endpoint lookup yang sama seperti Flutter).

31. [Samakan format ID AO/LO dengan backend] Dokumentasikan dan pastikan format ID yang digunakan di frontend (`idAO`, `idLO`) konsisten dengan field yang disimpan di database (misalnya `ID_AO`, `ID_LO`):
    - Jika backend yang bertugas meng-generate ID, matikan/menghapus fungsi generator ID di `AODataScreen` dan `LODataScreen` dan gunakan nilai ID dari response backend.
    - Jika generator ID tetap diperlukan di frontend, pastikan pola yang digunakan sama persis dengan yang diharapkan backend dan tidak menyebabkan konflik di database.

32. [Handling error & loading state AO/LO] Tambahkan spesifikasi untuk penanganan:
    - State loading saat list AO/LO pertama kali di-load dan saat operasi create/update/delete berlangsung.
    - Penanganan error (misalnya tampilkan pesan error ringan di UI) ketika request ke `/data-ao` atau `/data-lo` gagal.
    - Pastikan tidak ada lagi alert placeholder seperti “Export PDF/Excel - Fitur ini akan mengunduh data ...” yang mengindikasikan mock; jika export belum terhubung ke backend, tandai sebagai TODO di plan terpisah.

33. [Verifikasi end-to-end modul Data AO] Uji alur lengkap pada React:
    - Login sebagai user yang sah.
    - Buka `Data AO`, pastikan data yang tampil berasal dari backend (sama dengan yang terlihat dari Flutter atau dari database).
    - Tambah AO baru, ubah AO, dan hapus AO; pastikan perubahan tercermin di database Laravel (bisa diverifikasi via Flutter atau alat lain).

34. [Verifikasi end-to-end modul Data LO] Uji alur lengkap pada React:
    - Login, buka `Data LO`, pastikan list berasal dari backend.
    - Lakukan operasi tambah/ubah/hapus LO dan pastikan hasilnya konsisten dengan backend dan dengan frontend Flutter.

## Risks / Catatan
- Perbedaan kecil dalam struktur request/response antara implementasi Flutter dan React dapat menyebabkan bug yang hanya muncul di salah satu client; perlu disiplin untuk meniru kontrak API yang sama.
- Penyimpanan token di browser memiliki risiko keamanan tersendiri; untuk tahap awal digunakan solusi yang sederhana, namun perlu dipertimbangkan peningkatan keamanan di iterasi selanjutnya.
- Menunda integrasi modul `data-kunjungan` berarti ada gap fungsional antara Flutter dan React; perlu komunikasi yang jelas di level UX agar user tidak bingung.
- Jika di masa depan dilakukan perubahan besar di Laravel API, perlu dipastikan bahwa perubahan tersebut kompatibel dengan kedua client (Flutter dan React) atau disertai strategi migrasi yang jelas.

