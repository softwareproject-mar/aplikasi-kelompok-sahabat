# Checklist: Aplikasi (APK) Terhubung ke Backend

Agar app yang sudah di-build (APK) bisa login dan fetch ke backend, pastikan berikut ini.

---

## 1. Backend (Laravel di server)

- **CORS** (`config/cors.php`) mengizinkan origin dari app:
  - `capacitor://localhost`, `ionic://localhost`, `http(s)://localhost`, `null`
  - Pattern: `capacitor://`, `ionic://`, dan domain server API jika dipakai dari web
- Setelah ubah config: deploy ke server, lalu jalankan `php artisan config:clear` (atau `config:cache` sesuai workflow).
- Server (103.253.212.105) bisa diakses dari internet (firewall/nginx mengizinkan request ke `api/*`).

---

## 2. Project App (Kelompok Sahabat Obor Mas)

- **.env** berisi URL API yang dipakai production:
  ```env
  VITE_API_BASE_URL=http://103.253.212.105/obormas/api
  ```
- **Android** punya network security yang mengizinkan HTTP (cleartext):
  - File: `android/app/src/main/res/xml/network_security_config.xml`
  - `AndroidManifest.xml` memakai `android:networkSecurityConfig="@xml/network_security_config"`

---

## 3. Urutan build APK

1. Cek isi `.env` (VITE_API_BASE_URL = URL backend production).
2. Build web: `pnpm build`
3. Sync ke native: `pnpm run cap:sync`
4. Buka Android Studio → build APK atau Run ke device.

Tanpa langkah 2 dan 3, APK bisa masih pakai bundle lama atau URL lama.

---

## 4. Cek koneksi dari HP / emulator

- Di browser HP (atau browser di emulator) buka: `http://103.253.212.105/obormas/api/...` (endpoint yang dipakai app).
- Kalau tidak bisa buka → masalah jaringan/firewall/server, bukan di kode app.

## 5. Testing di emulator dengan backend di laptop (Laragon)

- Dari emulator Android, **localhost** = emulator sendiri, bukan laptop.
- Untuk akses backend yang jalan di laptop (mis. `http://localhost:8000`), pakai IP khusus emulator: **10.0.2.2**.
- Sementara untuk tes, di `.env` bisa pakai:
  ```env
  VITE_API_BASE_URL=http://10.0.2.2:8000/api
  ```
- Lalu `pnpm build` → `cap sync` → jalankan app di emulator. Setelah selesai tes, kembalikan `.env` ke URL production (103.253.212.105) dan build ulang untuk APK rilisan.
