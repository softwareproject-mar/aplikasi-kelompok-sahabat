# Plan: Feedback & Keandalan Simpan Data Kunjungan

## Context
- Fitur simpan data kunjungan di frontend React (`DataKunjunganContent`) sudah memanggil backend Laravel (`POST /data-kunjungan`) via `createKunjungan`.
- Backend Laravel sudah siap menerima FormData dan mengembalikan response JSON 201 bila sukses.
- Saat ini, ketika user klik tombol **Simpan**:
  - Jika validasi frontend gagal (field wajib kosong atau foto belum diambil), fungsi `handleSave` langsung `return` tanpa memberi tahu user.
  - Jika request ke server gagal (network / 401 / error lain), error hanya muncul di console (`console.error`), tidak ada feedback visual di UI.
  - Jika berhasil, hanya tabel yang bertambah dan modal tertutup; tidak ada pesan sukses eksplisit.

## Goal
- Memberikan feedback yang jelas ke user ketika:
  - Form belum lengkap sehingga request tidak dikirim.
  - Request ke server gagal (network, auth, atau error dari backend).
  - Request berhasil (data tersimpan).
- Memastikan klik tombol **Simpan** selalu menghasilkan respon yang terasa (visual/message), bukan diam saja.

## Detailed Specifications

### 1. Validasi frontend & pesan error form
- File: `src/app/components/DataKunjunganContent.tsx`
- Perubahan:
  - Tambah state error sederhana, misalnya `formError: string | null` dan/atau `apiError: string | null`.
  - Ubah awal fungsi `handleSave`:
    - Sebelum `return` saat ada field kosong, set `formError` dengan pesan yang jelas, misalnya:
      - `"Lengkapi semua field dan ambil foto bukti kunjungan sebelum menyimpan."`
    - Jika semua field sudah terisi, `formError` di-reset ke `null` sebelum memanggil `createKunjungan`.
  - Tampilkan `formError` di area bawah form (misalnya di atas tombol Batal/Simpan) dengan style teks merah kecil.
  - `isFormValid` tetap dipakai untuk `disabled` tombol Simpan, tapi user punya konteks kenapa tombol tidak aktif / kenapa Simpan tidak jalan.

### 2. State loading saat simpan
- File: `src/app/components/DataKunjunganContent.tsx`
- Perubahan:
  - Tambahkan state `isSaving: boolean` default `false`.
  - Di `handleSave`:
    - Set `isSaving` ke `true` sebelum memanggil `createKunjungan`.
    - Di `finally`, set kembali `isSaving` ke `false`.
  - Tombol Simpan:
    - Tambahkan `disabled={ !isFormValid || isSaving }`.
    - Ubah label menjadi:
      - `"Menyimpan..."` saat `isSaving` true.
      - `"Simpan"` saat `isSaving` false.
    - Optional: ubah style (opacity / spinner kecil) untuk menandakan proses sedang berjalan.

### 3. Penanganan error API (network, 401, 4xx/5xx)
- File: `src/app/components/DataKunjunganContent.tsx`
- Perubahan:
  - Dalam blok `catch (e)` di `handleSave`:
    - Analisa object error:
      - Jika `error.status === 0` (network error dari `apiClient`), set `apiError` dengan pesan network misalnya: `"Tidak dapat terhubung ke server. Periksa koneksi internet atau coba lagi beberapa saat."`
      - Jika `error.status === 401`, selain set `apiError` dengan pesan `"Sesi login Anda telah berakhir. Silakan login ulang lalu coba simpan kembali."`, juga boleh memicu callback logout global (bila tersedia) atau minta user masuk lagi di layar lain (minimal pesan jelas).
      - Jika `error.status === 422` dan ada `error.body.errors`, bentuk pesan singkat dari pesan validasi pertama.
      - Untuk status lain (500, dll.), gunakan fallback `"Terjadi kesalahan di server saat menyimpan data kunjungan."`
  - Tampilkan `apiError` di area yang sama/berdekatan dengan `formError` (misalnya dibedakan warna atau ikon).

### 4. Feedback sukses setelah simpan
- File: `src/app/components/DataKunjunganContent.tsx`
- Perubahan:
  - Setelah `createKunjungan` sukses dan sebelum modal ditutup:
    - Bisa menggunakan salah satu:
      - a) Toast global sederhana (kalau sudah ada komponen global / pattern di app).
      - b) Atau pesan sukses ringan di dalam modal sebelum modal tertutup (misalnya diatur 0.5 detik).
    - Untuk versi minimal, cukup:
      - Modal ditutup.
      - Data baru muncul di tabel.
      - Optional: log `console.info("Data kunjungan berhasil disimpan")` selama pengembangan.
  - Pastikan `formError` dan `apiError` di-reset ke `null` ketika:
    - Modal dibuka (openAdd / openEdit).
    - Simpan berhasil (sebelum `setShowForm(false)`).

### 5. Konsistensi dengan autentikasi & session timeout
- File: `src/state/authStore.tsx` (referensi), `src/app/components/DataKunjunganContent.tsx`
- Perubahan:
  - Tanpa mengubah `authStore`, `DataKunjunganContent` cukup:
    - Menangani kasus 401 dengan pesan user-friendly.
  - Jika terdapat utilitas global untuk session expired handler (via `registerSessionExpiredHandler`):
    - Opsional: reuse mekanisme tersebut ketika mendapat 401 di `handleSave`.
  - Fokus plan ini: cukup memberi tahu user di layar kunjungan bahwa sesi habis, jangan diam.

## Implementation Checklist
1. Tambahkan state `formError` dan `apiError` (string | null) di `DataKunjunganContent`, serta render blok UI untuk menampilkan pesan error tersebut di area bawah form.
2. Ubah awal `handleSave` untuk:
   - Mengisi `formError` dengan pesan yang jelas ketika ada field wajib (termasuk foto) yang kosong.
   - Mereset `formError` ke `null` ketika validasi lolos sebelum memanggil `createKunjungan`.
3. Tambahkan state `isSaving` di `DataKunjunganContent`, set `isSaving = true` sebelum memanggil `createKunjungan`, dan `isSaving = false` dalam blok `finally`.
4. Update tombol Simpan agar:
   - Disabled ketika `!isFormValid || isSaving`.
   - Menampilkan label `"Menyimpan..."` saat `isSaving === true`.
5. Di blok `catch` dalam `handleSave`, mapping error dari `apiFetch`:
   - Tangani khusus `status === 0` (network error) dengan pesan koneksi.
   - Tangani khusus `status === 401` (sesi habis) dengan pesan login ulang.
   - Tangani khusus `status === 422` (validasi backend) bila ada `error.body.errors`, ambil pesan pertama.
   - Untuk status lain, gunakan pesan fallback error server umum.
   - Set `apiError` sesuai pesan yang dipilih.
6. Pastikan `formError` dan `apiError` direset ke `null` ketika:
   - Modal form dibuka (`openAdd` / `openEdit`).
   - Simpan berhasil, sebelum menutup modal dan mereset form.
7. (Opsional) Tambahkan log `console.info` atau toast sukses sederhana setelah simpan berhasil untuk memudahkan QA, memastikan user melihat tanda bahwa data telah tersimpan.

## Risks / Catatan
- Perubahan ini hanya menambah feedback dan tidak mengubah payload ke backend, sehingga risiko terhadap data dan API sangat rendah.
- Perlu memastikan pesan error yang muncul tidak membocorkan detail teknis (stack trace) ke user akhir; cukup pesan tinggi level.
- Jika nanti ada design system khusus untuk toast/alert di project, UI error/success bisa disesuaikan dengan komponen tersebut untuk konsistensi.

