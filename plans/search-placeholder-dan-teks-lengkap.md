# Plan: Search Bar Placeholder & Penulisan Teks Lengkap (Tanpa Singkatan)

## Context

- Proyek: Kelompok Sahabat Obor Mas (folder `Kelompok Sahabat Obor Mas` saja).
- Dua penyesuaian yang diminta:
  1. Search bar: placeholder/help text general sesuai data yang dicari per halaman.
  2. Teks lengkap: tidak ada singkatan di form tambah/ubah (No → Nomor, Tgl → Tanggal, dll). Pengecualian: penomoran tabel boleh pakai "No".

## Goal

1. Semua search bar punya placeholder yang general dan jelas sesuai halaman.
2. Semua form tambah/ubah dan label menggunakan teks lengkap; tabel penomoran tetap "No".

## Detailed Specifications

### 1. Search Bar Placeholder

| File | Halaman | Placeholder Baru |
|------|---------|------------------|
| `src/app/components/DataKunjunganContent.tsx` | Data Kunjungan | `Cari data kunjungan` (sudah tepat, boleh pertahankan atau pastikan konsisten) |
| `src/app/components/KetuaKSDataScreen.tsx` | Ketua Kelompok Sahabat | `Cari ketua kelompok sahabat` |
| `src/app/components/SekretarisKSDataScreen.tsx` | Sekretaris | `Cari data sekretaris` |
| `src/app/components/MemberDataScreen.tsx` | Anggota | `Cari data anggota` |
| `src/app/components/LODataScreen.tsx` | Data LO | `Cari data LO` |
| `src/app/components/AODataScreen.tsx` | Data AO | `Cari data AO` |
| `src/app/components/DataPengelolaScreen.tsx` | Data Pengelola | `Cari data pengelola` |
| `src/app/components/DataTrsScreen.tsx` | Data Transaksi | `Cari data transaksi` |
| `src/app/components/DataPenghasilanScreen.tsx` | Data Penghasilan | `Cari data penghasilan` |
| `src/app/components/JlhKeluargaDataScreen.tsx` | Jumlah Keluarga | `Cari data jumlah keluarga` |
| `src/app/components/KelompokSahabatScreen.tsx` | Kelompok Sahabat | `Cari kelompok sahabat` |

### 2. Singkatan → Teks Lengkap (Form & Label)

- **No** → **Nomor** (kecuali kolom penomoran tabel: tetap "No")
- **Tgl** → **Tanggal** (jika ada)
- **dll** → **dan lainnya**
- **No Anggota** → **Nomor Anggota**
- **No SK** → **Nomor SK**

**Lokasi perubahan:**

| File | Perubahan |
|------|-----------|
| `LODataScreen.tsx` | Label "No Anggota" → "Nomor Anggota"; placeholder "Ketik nomor anggota" → "Ketik Nomor Anggota"; kolom tabel "No Anggota" → "Nomor Anggota". Tabel penomoran tetap "No". |
| `AODataScreen.tsx` | Label "No Anggota" → "Nomor Anggota"; placeholder "Otomatis terisi dari No Anggota" → "Otomatis terisi dari Nomor Anggota"; kolom tabel "No Anggota" → "Nomor Anggota". Tabel penomoran tetap "No". |
| `MemberDataScreen.tsx` | Label "No Anggota" → "Nomor Anggota"; placeholder "Otomatis terisi dari No Anggota" → "Otomatis terisi dari Nomor Anggota"; kolom tabel "No Anggota" → "Nomor Anggota". Tabel penomoran tetap "No". |
| `DataKunjunganContent.tsx` | Label "No Anggota" → "Nomor Anggota"; placeholder autocomplete "No Anggota" → "Nomor Anggota"; kolom tabel "No Anggota" → "Nomor Anggota". Tabel penomoran tetap "No". |
| `KetuaKSDataScreen.tsx` | Label "No Anggota", "No SK" → "Nomor Anggota", "Nomor SK"; placeholder "Ketik minimal 3 karakter No Anggota / Nama" → "Ketik minimal 3 karakter Nomor Anggota / Nama"; placeholder "Aktif / Tidak Aktif / dll" → "Aktif / Tidak Aktif / dan lainnya"; placeholder "Masukkan No SK jika ada" → "Masukkan Nomor SK jika ada"; pesan error "No Anggota wajib diisi" → "Nomor Anggota wajib diisi"; kolom tabel. |
| `SekretarisKSDataScreen.tsx` | Sama seperti KetuaKSDataScreen untuk "No Anggota", "No SK", "dll", placeholder autocomplete, label. |
| `DataPengelolaScreen.tsx` | Label "No Anggota" → "Nomor Anggota"; placeholder autocomplete "No Anggota" → "Nomor Anggota"; kolom tabel. |
| `DataPenghasilanScreen.tsx` | Label "No Anggota" → "Nomor Anggota"; placeholder autocomplete (jika ada). |
| `JlhKeluargaDataScreen.tsx` | Label "No Anggota" → "Nomor Anggota"; placeholder autocomplete (jika ada); kolom tabel. |
| `src/config/exportConfig.ts` | Header "No Anggota" → "Nomor Anggota"; "No SK" → "Nomor SK". |

**Pengecualian:** Kolom header tabel yang berfungsi sebagai **penomoran urut baris** tetap menggunakan "No".

## Implementation Checklist

1. **DataKunjunganContent.tsx** – Set placeholder search bar ke `Cari data kunjungan`; ganti label/placeholder "No Anggota" → "Nomor Anggota"; ganti header kolom tabel "No Anggota" → "Nomor Anggota".
2. **KetuaKSDataScreen.tsx** – Set placeholder search bar ke `Cari ketua kelompok sahabat`; ganti label/placeholder "No Anggota" dan "No SK" ke bentuk lengkap; ganti "dll" → "dan lainnya"; ganti pesan error yang memakai "No Anggota"; ganti kolom tabel yang relevan.
3. **SekretarisKSDataScreen.tsx** – Set placeholder search bar ke `Cari data sekretaris`; ganti label/placeholder "No Anggota" dan "No SK"; ganti "dll" → "dan lainnya"; ganti pesan error; ganti kolom tabel.
4. **MemberDataScreen.tsx** – Pastikan placeholder search bar `Cari data anggota`; ganti label/placeholder "No Anggota" → "Nomor Anggota"; ganti kolom tabel.
5. **LODataScreen.tsx** – Pastikan placeholder search bar `Cari data LO`; ganti label/placeholder "No Anggota" → "Nomor Anggota"; ganti kolom tabel.
6. **AODataScreen.tsx** – Pastikan placeholder search bar `Cari data AO`; ganti label/placeholder "No Anggota" → "Nomor Anggota"; ganti kolom tabel.
7. **DataPengelolaScreen.tsx** – Set placeholder search bar ke `Cari data pengelola`; ganti label/placeholder "No Anggota" → "Nomor Anggota"; ganti kolom tabel jika ada.
8. **DataTrsScreen.tsx** – Set placeholder search bar ke `Cari data transaksi` (bukan "Filter No Anggota").
9. **DataPenghasilanScreen.tsx** – Set placeholder search bar ke `Cari data penghasilan`; ganti label "No Anggota" → "Nomor Anggota" di form dan tabel jika ada.
10. **JlhKeluargaDataScreen.tsx** – Set placeholder search bar ke `Cari data jumlah keluarga`; ganti label "No Anggota" → "Nomor Anggota" di form dan tabel jika ada.
11. **KelompokSahabatScreen.tsx** – Set placeholder search bar ke `Cari kelompok sahabat`.
12. **exportConfig.ts** – Ganti header "No Anggota" → "Nomor Anggota" dan "No SK" → "Nomor SK".

## Risks / Catatan

- Setelah implementasi, lakukan pengecekan manual agar tidak ada placeholder atau label yang terlewat.
- Hanya mengubah file di folder Kelompok Sahabat Obor Mas.
- Kolom penomoran urut tabel tetap memakai "No".
