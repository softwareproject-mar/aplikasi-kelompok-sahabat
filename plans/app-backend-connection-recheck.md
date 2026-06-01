# Recheck: Kenapa Aplikasi (APK) Tidak Bisa Terhubung ke Backend

Ringkasan penyebab dan checklist agar app Kelompok Sahabat Obor Mas (Capacitor/APK) bisa terhubung ke backend.

---

## 1. URL API salah di dalam APK (paling sering)

- **Penyebab:** Nilai `VITE_API_BASE_URL` **di-bake saat build**. Kalau saat `pnpm build` isi `.env` pakai localhost atau kosong, APK akan request ke URL itu selamanya.
- **Cek:** Di Chrome Remote Debugging (chrome://inspect → WebView app), buka Console. Harus ada log: `[apiClient] API_BASE_URL = http://103.253.212.105/obormas/api`. Kalau yang muncul localhost atau undefined, build ulang dengan `.env` yang benar.
- **Perbaikan:**
  1. Buka `.env`, pastikan **hanya satu** baris aktif:  
     `VITE_API_BASE_URL=http://103.253.212.105/obormas/api`
  2. Jalankan: `pnpm build` → `pnpm run cap:sync`
  3. Di Android Studio: Build → Rebuild Project → Build APK(s) atau Run.
  4. Uninstall app lama dari HP, pasang APK baru.

---

## 2. Backend tidak bisa diakses dari HP/emulator

- **Penyebab:** Firewall, server mati, atau HP/emulator tidak satu jaringan dengan server.
- **Cek:** Dari **browser di HP** (atau emulator) buka:  
  `http://103.253.212.105/obormas/api/auth/login`  
  (boleh pakai method GET; yang penting bisa load/response). Kalau tidak bisa buka, masalah di jaringan/server, bukan di kode app.
- **Perbaikan:** Nyalakan backend, pastikan 103.253.212.105 bisa diakses dari jaringan yang dipakai HP (WiFi/data). Kalau backend cuma di laptop (Laragon), dari emulator pakai URL `http://10.0.2.2:8000/api` di `.env` (lihat bagian Emulator di bawah).

---

## 3. CORS memblokir response dari app

- **Penyebab:** Request dari WebView punya origin `capacitor://localhost` atau `null`. Kalau backend tidak mengizinkan origin itu, browser/WebView memblokir response → "Failed to fetch" / "Tidak dapat terhubung ke server".
- **Cek:** Di backend (Laravel) `config/cors.php` harus ada:
  - `capacitor://localhost`, `ionic://localhost`, `null` di `allowed_origins`
  - Atau pattern `#^capacitor://#`, `#^ionic://#` di `allowed_origins_patterns`
- **Perbaikan:** Deploy `config/cors.php` yang sudah berisi origin/pattern di atas ke **server 103.253.212.105**, lalu di server jalankan:  
  `php artisan config:clear`  
  (atau `php artisan config:cache` jika biasa pakai cache).

---

## 4. Android memblokir HTTP (cleartext)

- **Penyebab:** Android 9+ default memblokir cleartext (HTTP). Request ke `http://...` gagal tanpa konfigurasi.
- **Cek:** Di project Android harus ada:
  - `android/app/src/main/res/xml/network_security_config.xml`  
    dengan `base-config cleartextTrafficPermitted="true"`
  - Di `AndroidManifest.xml`:  
    `android:networkSecurityConfig="@xml/network_security_config"`
- **Perbaikan:** Sudah diset di project; kalau pernah dihapus, tambahkan lagi seperti di atas.

---

## 5. Tes di emulator dengan backend di laptop (Laragon)

- Dari emulator, **localhost** = emulator sendiri, bukan laptop.
- Untuk akses backend di laptop pakai: **`http://10.0.2.2:8000/api`** (port sesuaikan dengan Laragon).
- **Langkah:**
  1. Di `.env` comment URL production, uncomment:  
     `VITE_API_BASE_URL=http://10.0.2.2:8000/api`
  2. Pastikan Laragon (backend) jalan di port 8000.
  3. `pnpm build` → `pnpm run cap:sync` → jalankan app di emulator.
  4. Untuk build APK rilisan, kembalikan `.env` ke URL production (103.253.212.105) dan build ulang.

---

## Checklist singkat (build APK yang bisa login)

| # | Cek | Lokasi |
|---|-----|--------|
| 1 | `.env` berisi `VITE_API_BASE_URL=http://103.253.212.105/obormas/api` (untuk production) | Project app |
| 2 | Setelah ubah .env: `pnpm build` lalu `pnpm run cap:sync` | Terminal |
| 3 | Network security config + manifest (cleartext) | android/ |
| 4 | CORS di backend allow `capacitor://localhost`, `null`, pattern capacitor/ionic | backend-app + server |
| 5 | Dari browser HP bisa akses `http://103.253.212.105/obormas/api/...` | Browser HP |

Setelah semua ✓, build APK lagi, uninstall app lama, pasang APK baru, lalu coba login.
