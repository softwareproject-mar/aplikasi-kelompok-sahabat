# Plan: Auto Logout Jika Tidak Aktif Selama 5 Menit

## Context

- Saat ini tidak ada mekanisme auto logout. Logout hanya manual dari Profil.
- Token disimpan di `localStorage` dengan key `auth_token`.
- AuthProvider mengelola `user`, `token`, `login`, `logout`.
- App mengontrol `currentScreen`; `onLogout` mengarahkan ke login.
- Platform: React + Vite, Capacitor (web + Android + iOS).

## Goal

1. Auto logout setelah 5 menit tidak ada aktivitas.
2. Dua kondisi:
   - **Kondisi 1:** User pindah ke aplikasi lain → kembali setelah ≥5 menit → akun sudah logout.
   - **Kondisi 2:** User tetap di aplikasi tapi tidak ada aktivitas 5 menit → logout otomatis.
3. Tujuan: meningkatkan keamanan akun.

## Detailed Specifications

### 1. Idle Timeout Service

**File baru:** `src/services/idleTimeoutService.ts`

- Export function `createIdleTimeout(options)` yang mengembalikan objek dengan method:
  - `start()`: memulai timer idle.
  - `reset()`: mereset timer ke 0 (dipanggil pada setiap aktivitas).
  - `stop()`: menghentikan timer dan membersihkan listener.
- Parameter `options`:
  - `timeoutMs: number` = 5 * 60 * 1000 (300000).
  - `onTimeout: () => void`: callback saat timeout tercapai.
- **Kondisi 2 – In-app idle:** Pasang listener ke `document` untuk event: `mousedown`, `keydown`, `scroll`, `touchstart`. Pada setiap event, panggil `reset()`.
- **Kondisi 1 – App di background:** Pasang listener `visibilitychange`:
  - Saat `document.visibilityState === "hidden"`: simpan `lastHiddenAt = Date.now()`, panggil `stop()` (timer tidak perlu berjalan saat background).
  - Saat `document.visibilityState === "visible"`: cek `Date.now() - lastHiddenAt >= timeoutMs`. Jika ya, panggil `onTimeout()`. Jika tidak, panggil `start()` kembali.
- Gunakan `setTimeout` dan `clearTimeout`; simpan ID timer untuk dibersihkan.
- Pastikan tidak ada memory leak: lepaskan semua listener di `stop()`.

### 2. AuthProvider – Integrasi Idle Timeout

**File:** `src/state/authStore.tsx`

- Tambah ke interface `AuthContextValue`: `registerSessionExpiredHandler: (fn: () => void) => void` (opsional, untuk navigasi).
- Dalam `AuthProvider`:
  - Gunakan `useRef` untuk menyimpan handler: `sessionExpiredHandlerRef = useRef<(() => void) | null>(null)`.
  - `registerSessionExpiredHandler` menyimpan `fn` ke ref.
  - Buat instance `idleTimeoutService` dengan `useRef` (supaya stabil).
  - `onTimeout` callback: panggil `logout()`, lalu `sessionExpiredHandlerRef.current?.()`.
  - `useEffect` bergantung pada `isAuthenticated`:
    - Jika `isAuthenticated`: panggil `idleTimeoutService.current.start()`.
    - Jika tidak: panggil `idleTimeoutService.current.stop()`.
  - `useEffect` cleanup saat unmount: panggil `stop()`.
- Nilai `createIdleTimeout` dibuat di `useEffect` atau saat mount, dengan `logout` dan handler ref di closure.

### 3. App – Registrasi Handler & Navigasi

**File:** `src/app/App.tsx`

- Import `useAuth`.
- Di dalam `App`, panggil `const { registerSessionExpiredHandler } = useAuth()`.
- `useEffect` (dependency `[registerSessionExpiredHandler]`): panggil `registerSessionExpiredHandler(() => setCurrentScreen("login"))`.
- Pastikan registrasi hanya sekali; handler harus mengarahkan ke login saat session expired.

### 4. Konstanta

- Timeout idle: `5 * 60 * 1000` ms = 300000 ms.
- Bisa ditempatkan di `src/config/constants.ts` atau inline di `idleTimeoutService` sebagai default.

## Implementation Checklist

1. **Buat `src/services/idleTimeoutService.ts`**
   - Implementasi `createIdleTimeout(options)` dengan `timeoutMs`, `onTimeout`.
   - Default `timeoutMs = 5 * 60 * 1000`.
   - Method `start()`, `reset()`, `stop()`.
   - Pasang listener aktivitas: `mousedown`, `keydown`, `scroll`, `touchstart` pada `document` (capture phase agar menangkap semua).
   - Pasang listener `visibilitychange` untuk logika background/foreground.
   - Pada `visibilitychange` ke `visible`: cek `lastHiddenAt`; jika ≥ 5 menit, panggil `onTimeout()`.
   - `stop()`: clearTimeout, removeEventListener untuk semua listener.

2. **Update `src/state/authStore.tsx`**
   - Tambah `registerSessionExpiredHandler` ke `AuthContextValue`.
   - Tambah `sessionExpiredHandlerRef` dengan `useRef`.
   - Implementasi `registerSessionExpiredHandler` yang menyimpan fn ke ref.
   - Buat instance idle service (dengan `useRef`) yang memanggil `logout()` dan `sessionExpiredHandlerRef.current?.()` di `onTimeout`.
   - `useEffect` untuk `isAuthenticated`: jika true panggil `start()`, jika false panggil `stop()`.
   - Cleanup di unmount: panggil `stop()`.
   - Sertakan `registerSessionExpiredHandler` di `value` context.

3. **Update `src/app/App.tsx`**
   - Import `useAuth`.
   - Panggil `registerSessionExpiredHandler` dari `useAuth()`.
   - `useEffect` memanggil `registerSessionExpiredHandler(() => setCurrentScreen("login"))`.

## Risks / Catatan

- **Platform:** Menggunakan Page Visibility API (`visibilitychange`). Di WebView (Capacitor) umumnya didukung saat app pindah ke background.
- **Event throttling:** Event `scroll` bisa sering; `reset()` harus idempoten dan ringan (hanya reset timer).
- **Race condition:** Pastikan `stop()` dipanggil sebelum membuat instance baru atau saat logout agar tidak ada callback ganda.
- **Pengecualian layar:** Idle berjalan selama `isAuthenticated`. Layar login/forgot-password dll tidak punya token, jadi idle tidak aktif di sana.
- **Tidak ada dialog:** Sesuai requirement, langsung logout dan redirect; tidak perlu konfirmasi.
