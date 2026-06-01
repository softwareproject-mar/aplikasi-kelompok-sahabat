# Plan: Status Dropdown 5 Form Kelompok Sahabat

## Context
- Lima layar target (`Data AO`, `Data LO`, `Sekretaris KS`, `Ketua KS`, `Kelompok Sahabat`) saat ini masih memakai input teks bebas untuk field status.
- Payload API pada tiap service mengirim nilai `STAT` langsung dari input user, sehingga berisiko nilai tidak konsisten.
- Tabel/list pada tiap layar menampilkan nilai status mentah dari backend (kode atau teks bebas) tanpa normalisasi label.
- Requirement yang disepakati: user memilih via dropdown, nilai yang dikirim tetap kode (`A`, `B`, `N`), dan yang ditampilkan di UI adalah label (`Aktif`, `Blokir`, `Non Aktif`).

## Goal
- Menstandarkan input status pada 5 layar menjadi dropdown dengan opsi tetap `A/B/N`.
- Menjamin payload API tetap mengirim kode `A`, `B`, atau `N` ke field backend `STAT`.
- Menampilkan label user-friendly pada tabel/list: `Aktif`, `Blokir`, `Non Aktif`.

## Detailed Specifications
- **Tambahan konstanta dan helper per layar target**
  - Tambah `STATUS_OPTIONS` dengan isi:
    - `{ value: "A", label: "Aktif" }`
    - `{ value: "B", label: "Blokir" }`
    - `{ value: "N", label: "Non Aktif" }`
  - Tambah helper `normalizeStatus(code: string): string` yang mengembalikan `A` jika nilai di luar `A/B/N`.
  - Tambah helper `getStatusLabel(code: string): string` untuk mapping kode ke label tampilan tabel.

- **File 1: `src/app/components/AODataScreen.tsx`**
  - Ubah default `formData.status` dari `""` menjadi `"A"` pada:
    - inisialisasi state form
    - fungsi `resetForm`
  - Pada `openEditForm`, set status dengan `normalizeStatus(ao.status || "")`.
  - Ganti field input status (`<input type="text">`) menjadi `<select>` dengan `STATUS_OPTIONS`.
  - Render kolom tabel status menggunakan `getStatusLabel(ao.status || "")`.
  - Biarkan payload create/update tetap memakai `formData.status` agar `STAT` tetap kode.

- **File 2: `src/app/components/LODataScreen.tsx`**
  - Ubah default `formData.status` dari `""` menjadi `"A"` pada:
    - inisialisasi state form
    - fungsi `resetForm`
  - Pada `openEditForm`, set status dengan `normalizeStatus(lo.status || "")`.
  - Ganti field input status (`<input type="text">`) menjadi `<select>` dengan `STATUS_OPTIONS`.
  - Render kolom tabel status menggunakan `getStatusLabel(lo.status || "")`.
  - Payload create/update tetap kirim kode via `formData.status`.

- **File 3: `src/app/components/SekretarisKSDataScreen.tsx`**
  - Ubah default `formData.status` dari `""` menjadi `"A"` pada:
    - inisialisasi state form
    - `resetSekretarisForm`
    - blok `setFormData` saat klik tombol Tambah
  - Pada set data edit (`setFormData` ketika klik tombol edit), gunakan `normalizeStatus(item.status || "")`.
  - Ganti field input status modal dari teks bebas menjadi `<select>` dengan `STATUS_OPTIONS`.
  - Render kolom tabel status menggunakan `getStatusLabel(item.status || "")`.
  - Payload `createSekretarisKs` dan `updateSekretarisKs` tetap pakai `formData.status` (kode).

- **File 4: `src/app/components/KetuaKSDataScreen.tsx`**
  - Ubah default `formData.status` dari `""` menjadi `"A"` pada:
    - inisialisasi state form
    - `resetKetuaForm`
    - blok `setFormData` saat klik tombol Tambah
  - Pada set data edit (`setFormData` ketika klik tombol edit), gunakan `normalizeStatus(item.status || "")`.
  - Ganti field input status modal dari teks bebas menjadi `<select>` dengan `STATUS_OPTIONS`.
  - Render kolom tabel status menggunakan `getStatusLabel(item.status || "")`.
  - Payload `createKetuaKs` dan `updateKetuaKs` tetap pakai `formData.status` (kode).

- **File 5: `src/app/components/KelompokSahabatScreen.tsx`**
  - Ubah default `formData.status` dari `""` menjadi `"A"` pada:
    - inisialisasi state form
    - `resetForm`
  - Saat masuk mode edit (`setFormData` di tombol edit), gunakan `normalizeStatus(kelompok.status || "")`.
  - Ganti field input status (`<input type="text">`) menjadi `<select>` dengan `STATUS_OPTIONS`.
  - Render kolom tabel status menggunakan `getStatusLabel(kelompok.status || "")`.
  - Payload `createKelSah`/`updateKelSah` tetap kirim `formData.status` sebagai kode.

- **Konsistensi lintas layar**
  - Label tampilan harus konsisten: `Aktif`, `Blokir`, `Non Aktif`.
  - Tidak ada perubahan kontrak service (`src/services/*.ts`) karena saat ini service sudah memetakan `status` ke `STAT`.
  - Tetap kompatibel untuk data existing kosong; untuk data lama non-standar, tampilan edit difallback ke `A` melalui `normalizeStatus`.

## Implementation Checklist
1. Tambahkan `STATUS_OPTIONS`, `normalizeStatus`, dan `getStatusLabel` di `src/app/components/AODataScreen.tsx`.
2. Ubah default status menjadi `"A"` pada inisialisasi state `formData` di `AODataScreen`.
3. Ubah default status menjadi `"A"` pada `resetForm` di `AODataScreen`.
4. Ubah pengisian status saat edit di `openEditForm` menggunakan `normalizeStatus` pada `AODataScreen`.
5. Ganti kontrol input status menjadi `<select>` opsi `A/B/N` pada form `AODataScreen`.
6. Ubah render kolom status tabel `AODataScreen` menjadi `getStatusLabel(...)`.
7. Tambahkan `STATUS_OPTIONS`, `normalizeStatus`, dan `getStatusLabel` di `src/app/components/LODataScreen.tsx`.
8. Ubah default status menjadi `"A"` pada inisialisasi state `formData` di `LODataScreen`.
9. Ubah default status menjadi `"A"` pada `resetForm` di `LODataScreen`.
10. Ubah pengisian status saat edit di `openEditForm` menggunakan `normalizeStatus` pada `LODataScreen`.
11. Ganti kontrol input status menjadi `<select>` opsi `A/B/N` pada form `LODataScreen`.
12. Ubah render kolom status tabel `LODataScreen` menjadi `getStatusLabel(...)`.
13. Tambahkan `STATUS_OPTIONS`, `normalizeStatus`, dan `getStatusLabel` di `src/app/components/SekretarisKSDataScreen.tsx`.
14. Ubah default status menjadi `"A"` pada inisialisasi state `formData` di `SekretarisKSDataScreen`.
15. Ubah default status menjadi `"A"` pada `resetSekretarisForm`.
16. Ubah default status menjadi `"A"` pada blok `setFormData` saat klik tombol Tambah di `SekretarisKSDataScreen`.
17. Ubah pengisian status saat edit (`setFormData` tombol edit) menggunakan `normalizeStatus` di `SekretarisKSDataScreen`.
18. Ganti kontrol input status modal menjadi `<select>` opsi `A/B/N` di `SekretarisKSDataScreen`.
19. Ubah render kolom status tabel `SekretarisKSDataScreen` menjadi `getStatusLabel(...)`.
20. Tambahkan `STATUS_OPTIONS`, `normalizeStatus`, dan `getStatusLabel` di `src/app/components/KetuaKSDataScreen.tsx`.
21. Ubah default status menjadi `"A"` pada inisialisasi state `formData` di `KetuaKSDataScreen`.
22. Ubah default status menjadi `"A"` pada `resetKetuaForm`.
23. Ubah default status menjadi `"A"` pada blok `setFormData` saat klik tombol Tambah di `KetuaKSDataScreen`.
24. Ubah pengisian status saat edit (`setFormData` tombol edit) menggunakan `normalizeStatus` di `KetuaKSDataScreen`.
25. Ganti kontrol input status modal menjadi `<select>` opsi `A/B/N` di `KetuaKSDataScreen`.
26. Ubah render kolom status tabel `KetuaKSDataScreen` menjadi `getStatusLabel(...)`.
27. Tambahkan `STATUS_OPTIONS`, `normalizeStatus`, dan `getStatusLabel` di `src/app/components/KelompokSahabatScreen.tsx`.
28. Ubah default status menjadi `"A"` pada inisialisasi state `formData` di `KelompokSahabatScreen`.
29. Ubah default status menjadi `"A"` pada `resetForm` di `KelompokSahabatScreen`.
30. Ubah pengisian status saat edit (`setFormData` tombol edit) menggunakan `normalizeStatus` di `KelompokSahabatScreen`.
31. Ganti kontrol input status modal menjadi `<select>` opsi `A/B/N` di `KelompokSahabatScreen`.
32. Ubah render kolom status tabel `KelompokSahabatScreen` menjadi `getStatusLabel(...)`.
33. Verifikasi seluruh payload create/update pada 5 layar tetap mengirim kode status (`A/B/N`) ke `STAT`.
34. Jalankan pengecekan lint/typecheck pada file yang diubah dan pastikan tidak ada error baru.
35. Lakukan uji manual alur tambah, ubah, dan tampilan tabel di 5 layar untuk memastikan mapping kode-label berjalan konsisten.

## Risks / Catatan
- Data historis yang bukan `A/B/N` akan dinormalisasi menjadi `A` saat dibuka dalam mode edit; ini aman untuk mencegah input tidak valid tetapi perlu awareness operasional.
- Perubahan hanya di layer UI komponen layar; tidak mengubah kontrak backend maupun struktur service.
- Perlu pengujian manual setiap layar karena masing-masing punya state dan modal flow yang sedikit berbeda.
