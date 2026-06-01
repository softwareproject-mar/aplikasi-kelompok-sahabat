# Plan: Role-Based Menu Display (Admin vs User)

## Context

- UI Kelompok Sahabat Obor Mas menampilkan grid menu di Beranda. Saat ini semua user melihat 11 icon yang sama.
- Backend sudah mengembalikan `role` (admin | user) di response login dan GET /auth/me.
- `authStore` menyimpan `user` (termasuk `role`) dari backend.
- Pembedaan akses hanya di icon yang tampil; CRUD tetap sama untuk menu yang bisa diakses.

## Goal

- Admin melihat semua 11 icon di Beranda.
- User biasa hanya melihat 4 icon: Data Transaksi, Kunjungan, Jumlah Keluarga, Penghasilan.
- Tab bawah (Beranda, Riwayat, Profil) tetap sama untuk kedua role.
- Jika user biasa somehow membuka layar admin-only (e.g. direct navigation), redirect ke Beranda.

## Detailed Specifications

### Menu ID mapping (dari HomeContent & MainDashboard)

| ID | Label | Admin | User |
|----|-------|-------|------|
| 1 | Anggota | ✓ | ✗ |
| 2 | Data LO | ✓ | ✗ |
| 3 | Data AO | ✓ | ✗ |
| 4 | Kelompok Sahabat | ✓ | ✗ |
| 5 | Ketua Kelompok Sahabat | ✓ | ✗ |
| 6 | Sekretaris | ✓ | ✗ |
| 7 | Penghasilan | ✓ | ✓ |
| 8 | Pengelola | ✓ | ✗ |
| 9 | Jumlah Keluarga | ✓ | ✓ |
| 10 | Kunjungan | ✓ | ✓ |
| 11 | Data Transaksi | ✓ | ✓ |

### File changes

#### 1. `src/state/authStore.tsx`

- Tambah `role?: string` ke interface `AuthUser`.
- Tidak ada perubahan logic; hanya typing agar `user.role` teridentifikasi dengan jelas.

#### 2. `src/app/components/HomeContent.tsx`

- Tambah prop opsional: `userRole?: string`.
- Definisikan konstanta: `const USER_MENU_IDS = [7, 9, 10, 11]` (Penghasilan, Jumlah Keluarga, Kunjungan, Data Transaksi).
- Buat `visibleMenuItems`:
  - Jika `userRole === 'admin'` atau `userRole` undefined/null → tampilkan semua `menuItems`.
  - Jika `userRole === 'user'` → filter `menuItems` yang `id` ada di `USER_MENU_IDS`.
- Render grid dari `visibleMenuItems` (bukan `menuItems`).
- Interface `HomeContentProps`: tambah `userRole?: string`.

#### 3. `src/app/components/MainDashboard.tsx`

- Baca `user?.role` dari `useAuth()`; simpan sebagai `userRole`.
- Pass `userRole={userRole ?? undefined}` ke `HomeContent`.
- Tambah guard saat render screen berdasarkan `activeMenu`:
  - Jika `userRole === 'user'` dan `activeMenu` dalam `[1,2,3,4,5,6,8]` (admin-only), jangan render screen tersebut; render `HomeContent` sebagai fallback dan reset `activeMenu` ke `null`.
  - Implementasi: `useEffect` yang mengecek kondisi ini dan memanggil `setActiveMenu(null)`.

## Implementation Checklist

1. [ ] Edit `src/state/authStore.tsx`: tambah `role?: string` ke interface `AuthUser`.
2. [ ] Edit `src/app/components/HomeContent.tsx`: tambah prop `userRole?: string` ke interface `HomeContentProps`.
3. [ ] Edit `src/app/components/HomeContent.tsx`: definisikan `USER_MENU_IDS = [7, 9, 10, 11]` di dalam component.
4. [ ] Edit `src/app/components/HomeContent.tsx`: buat variabel `visibleMenuItems` yang memfilter `menuItems` berdasarkan `userRole` (admin = semua, user = hanya id di USER_MENU_IDS).
5. [ ] Edit `src/app/components/HomeContent.tsx`: ubah `menuItems.map` menjadi `visibleMenuItems.map` di JSX.
6. [ ] Edit `src/app/components/MainDashboard.tsx`: baca `user?.role` dan pass sebagai `userRole` ke `HomeContent`.
7. [ ] Edit `src/app/components/MainDashboard.tsx`: tambah `useEffect` guard — jika `userRole === 'user'` dan `activeMenu` salah satu dari `[1,2,3,4,5,6,8]`, panggil `setActiveMenu(null)`.

## Risks / Catatan

- Jika backend tidak mengirim `role` (misal user lama), treat sebagai `undefined` → tampilkan semua menu (fallback aman ke admin view) atau bisa diubah ke `user` untuk default lebih restriktif. Plan saat ini: `undefined` → tampilkan semua (backward compatible).
- User biasa tidak bisa akses layar admin-only lewat UI normal; guard di MainDashboard mencegah akses via direct state/navigation.
- Backend role-based restriction (403 untuk endpoint admin-only) di luar scope plan ini; bisa ditambah nanti.
