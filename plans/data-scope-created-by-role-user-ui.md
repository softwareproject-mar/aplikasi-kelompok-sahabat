# Plan: Penyesuaian UI scope data per user (Kelompok Sahabat Obor Mas)

## Context

- Backend Laravel sudah menerapkan scope data berbasis `created_by` untuk modul:
  - Data Penghasilan (`/data-penghasilan`)
  - Data Jumlah Keluarga (`/data-jlh-keluarga`)
  - Data Transaksi (`/data-trs`)
  - Data Kunjungan (`/data-kunjungan`)
  - Kelompok Sahabat (`/kel-sah`)
  - Anggota (`/anggota`)
  - Data LO (`/data-lo`)
  - Data AO (`/data-ao`)
- Di frontend (Kelompok Sahabat Obor Mas), seluruh pemanggilan API sudah menggunakan `auth: true` sehingga backend bisa mengidentifikasi user & role.
- Saat ini, dari sisi UX:
  - Label di layar data/riwayat belum menjelaskan bahwa data yang ditampilkan/di-export untuk role `user` hanyalah data yang dia input sendiri.
  - Error 403 (misalnya bila user mencoba mengakses data yang bukan miliknya lewat URL/manual) akan diproses generik melalui `formatApiErrorMessage` dan tidak punya pesan kontekstual khusus.
  - Filter pencarian (mis. `NO_AGT`) tetap bekerja di dalam subset data user, tetapi teks dan penjelasan belum eksplisit menggambarkan bahwa ini adalah filter **di dalam data milik saya**, bukan global.

## Goal

- Menyesuaikan UI agar:
  - Jelas bahwa **role `user` hanya melihat dan mengekspor data yang dia input sendiri**, tanpa mengubah keamanan (yang sudah di-handle backend).
  - Error akses (403) tampil dengan pesan yang manusiawi dan konsisten.
  - Tidak mengubah perilaku untuk role `admin`/`super_admin`.

## Detailed Specifications

### 1. Penjelasan scope data di layar modul data (role `user`)

#### File yang terlibat

- `src/app/components/DataPenghasilanScreen.tsx`
- `src/app/components/JlhKeluargaDataScreen.tsx`
- `src/app/components/DataTrsScreen.tsx`
- `src/app/components/DataKunjunganContent.tsx`
- (opsional) layar lain yang menampilkan koleksi data untuk role user:
  - `MemberDataScreen.tsx` (anggota)
  - `LODataScreen.tsx`
  - `AODataScreen.tsx`
  - `KelompokSahabatScreen.tsx` (mode list bawaan, bukan tab riwayat)

#### Spesifikasi perubahan

- Tambah **informasi teks singkat** di atas tabel atau di bawah header setiap layar data khusus role `user`, misalnya:
  - `"Data yang tampil di sini adalah data yang Anda input sendiri."`
  - `"Export hanya berisi data yang Anda input."`
- Implementasi:
  - Menggunakan komponen `<p>` kecil dengan styling yang konsisten (contoh: teks abu-abu kecil di dalam card filter/toolbar).
  - Teks ditampilkan **tanpa cek role di frontend** (karena UI app saat ini tidak punya branching per role), tetapi secara faktual benar karena backend memang sudah scope per user untuk role `user`. Untuk admin, teks ini masih logis jika dirumuskan sebagai:
    - `"Untuk anggota biasa, data di sini terbatas pada data yang ia input sendiri."` (opsi jika ingin benar-benar akurat lintas role).

### 2. Penyesuaian label tombol export

#### File yang terlibat

- `src/app/components/DataPenghasilanScreen.tsx`:
  - Tombol export PDF/Excel di toolbar atas.
- `src/app/components/DataTrsScreen.tsx`:
  - Dua tombol export PDF/Excel di toolbar atas.
- `src/app/components/DataKunjunganContent.tsx`:
  - Tombol export PDF/Excel di area action atas tabel kunjungan.

#### Spesifikasi perubahan

- Ubah `title` / tooltip dan jika perlu teks pendamping agar jelas bahwa:
  - Export dilakukan untuk **data yang sedang terlihat di layar** (yang sudah di-scope backend).
  - Contoh:
    - Dari: `"Export PDF"` → Menjadi: `"Export PDF data yang Anda input"`
    - Dari: `"Export Excel"` → Menjadi: `"Export Excel data yang Anda input"`
- Tidak mengubah endpoint atau parameter yang dikirim; hanya label/tooltip UI.

### 3. Pesan error khusus untuk kasus akses ditolak (403)

#### File yang terlibat

- `src/lib/apiClient.ts`:
  - Fungsi `parseFetchResponse` dan `parseCapacitorHttpResponse` yang menangani:
    - `if (response.status === 401) { ... }`
    - `if (status === 401) { ... }`
- Seluruh screen yang menggunakan `formatApiErrorMessage`, terutama:
  - `DataPenghasilanScreen.tsx`
  - `JlhKeluargaDataScreen.tsx`
  - `DataTrsScreen.tsx`
  - `DataKunjunganContent.tsx`
  - `AODataScreen.tsx`, `LODataScreen.tsx`, `KetuaKSDataScreen.tsx`, `SekretarisKSDataScreen.tsx`, `KelompokSahabatScreen.tsx`, dll.

#### Spesifikasi perubahan

- Di `apiClient.ts`:
  - Saat status `403`, tetap lempar error seperti sekarang, **tetapi** pastikan `error.body` dan `error.status` dikirim utuh sehingga `formatApiErrorMessage` bisa membaca `body.message` jika backend mengirim pesan:
    - Misalnya `"Akses ditolak."` atau `"Anda tidak memiliki akses ke data ini."`.
- Di `formatApiErrorMessage` (saat ini sudah mengambil `body.message`), **tidak perlu ubah struktur**, cukup:
  - Pastikan semua screen yang menampilkan error tidak menimpa pesan untuk 403 dengan string generik seperti `"Gagal memuat data ..."`.
  - Jika status 403, gunakan teks final:
    - Jika ada `body.message` dari backend → tampilkan apa adanya.
    - Jika tidak ada, fallback: `"Anda tidak memiliki akses ke data ini."`.
- Implementasi di screen:
  - Di `catch` blok yang sekarang memakai:
    - `setError("Gagal memuat ...")` atau `setAddError(formatApiErrorMessage(e))`
  - Pastikan path yang mem-proses error list (load awal) memakai `formatApiErrorMessage` sehingga:
    - 403 akan terlihat sebagai “Anda tidak memiliki akses ke data ini” (atau pesan dari backend).

### 4. Penyesuaian teks di tab Riwayat (MainDashboard)

#### File yang terlibat

- `src/app/components/MainDashboard.tsx`
  - Bagian:
    - `activeTab === "history" && <KelompokSahabatScreen standaloneContentTab="riwayat" ... />`

#### Spesifikasi perubahan

- Di dalam `KelompokSahabatScreen` (file terpisah), untuk tab `"riwayat"`:
  - Pastikan heading/teks menjelaskan bahwa:
    - Untuk role `user`, riwayat yang tampil adalah **riwayat kunjungan yang ia input sendiri**.
  - Jika `KelompokSahabatScreen` sudah punya label generik, tambahkan subtext kecil di area header riwayat.

### 5. Dokumentasi singkat untuk QA

- Tambah bagian di `plans/deploy-files-created-by-scope.md` (backend) atau buat section di plan UI ini:
  - Menjelaskan cara QA memverifikasi:
    - Login sebagai `user` A → buat beberapa data di modul tertentu.
    - Login sebagai `user` B → pastikan:
      - Tidak melihat data A.
      - Export hanya berisi datanya B sendiri.
    - Admin bisa melihat semua data & export global.

## Implementation Checklist

1. Tambah plan UI ini ke repo frontend di `plans/data-scope-created-by-role-user-ui.md`.
2. **DataPenghasilanScreen**: 
   - Tambah teks penjelasan scope data di atas tabel.
   - Ubah `title` tombol export PDF/Excel agar menyebut “data yang Anda input”.
3. **JlhKeluargaDataScreen**:
   - Tambah teks penjelasan scope data di atas tabel.
   - Ubah label/tooltip export jika ada (mirip DataPenghasilan).
4. **DataTrsScreen**:
   - Tambah teks penjelasan scope data di atas tabel.
   - Ubah `title` tombol export PDF/Excel untuk menyebut “data yang Anda input”.
5. **DataKunjunganContent**:
   - Tambah teks penjelasan scope data di area atas (dekat tombol Tambah/Export).
   - Ubah `title` atau label export PDF/Excel agar menyebut “data yang Anda input”.
6. (Opsional) **MemberDataScreen**, **LODataScreen**, **AODataScreen**, **KelompokSahabatScreen (tab default)**:
   - Tambah teks kecil yang menjelaskan bahwa role user hanya melihat data yang dia input, jika sesuai dengan aturan backend saat ini.
7. Di `apiClient.ts`:
   - Verifikasi bahwa pada status `403` error object mengandung `status` dan `body` apa adanya (tidak di-wrap ulang dengan menghilangkan message).
8. Di `formatApiErrorMessage`:
   - Tambah fallback khusus untuk 403 jika `body.message` kosong: `"Anda tidak memiliki akses ke data ini."`.
9. Di semua screen yang menampilkan error dengan string hard-coded:
   - Ganti atau kombinasikan dengan `formatApiErrorMessage(e)` sehingga pesan 403 dari backend tertampilkan di UI.
10. Di `KelompokSahabatScreen` tab `"riwayat"`:
    - Tambah subtext bahwa riwayat yang ditampilkan adalah riwayat kunjungan yang dibuat user (untuk role user).
11. Jalankan build/test frontend:
    - `npm run lint` / `npm run build` (atau script yang berlaku) untuk memastikan tidak ada error TypeScript/ESLint.
12. Uji manual:
    - Login sebagai user biasa: verifikasi list & export hanya berisi data yang ia input, dan teks UI sesuai.
    - Coba akses data milik user lain (misalnya pakai ID/NO_AGT langsung) dan pastikan error 403 muncul dengan pesan yang ramah.
    - Login sebagai admin, pastikan tidak ada perubahan scope data yang tidak diinginkan.

