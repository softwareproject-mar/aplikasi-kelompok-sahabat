# Plan: Kelompok Sahabat Obor Mas – Konten Terpadu (Tab)

## Context

- Halaman **Kelompok Sahabat** (`KelompokSahabatScreen.tsx`) saat ini hanya menampilkan data kelompok (tabel CRUD).
- Konten **Riwayat Aktivitas** dan **Data Kunjungan** belum punya halaman; akan digabung ke dalam satu layar Kelompok Sahabat Obor Mas.
- Pakem (header, layout, style) tetap mengikuti Kelompok Sahabat; hanya isi konten yang dibagi per tab.

## Goal

1. Menyatukan tiga konten (Kelompok Sahabat, Riwayat Aktivitas, Data Kunjungan) dalam satu halaman Kelompok Sahabat Obor Mas.
2. Memakai satu header dan satu pakem layout untuk semua konten.
3. Navigasi antar konten via tab di bawah header (Kelompok Sahabat | Riwayat Aktivitas | Data Kunjungan).

## Detailed Specifications

### File yang diubah

- **Path:** `src/app/components/KelompokSahabatScreen.tsx`
- **Tidak ada file baru.** Semua perubahan di dalam komponen ini.

### State baru

- Nama state: `contentTab`
- Tipe: `"kelompok" | "riwayat" | "kunjungan"`
- Nilai awal: `"kelompok"`
- Fungsi: menentukan tab yang aktif dan konten mana yang di-render di area main content.

### Struktur layout (urutan dari atas)

1. **Header** – tidak diubah  
   - Tetap: wrapper `bg-gradient-to-r from-amber-400 to-amber-500`, decorative circles, safe area `h-6`, tombol back kiri, judul tengah "Kelompok Sahabat".

2. **Tab bar** – baru, langsung di bawah header  
   - Wrapper: `px-4 pt-3 pb-2` (atau pt-4 pb-3 agar konsisten area aksi).
   - Tiga tombol tab horizontal (flex, gap-2):
     - Label: "Kelompok Sahabat", "Riwayat Aktivitas", "Data Kunjungan".
     - Style aktif: background amber (mis. `bg-amber-500` atau `from-amber-400 to-amber-500`), teks `text-[#1e4070]` atau `text-white`, font semibold, rounded-xl.
     - Style tidak aktif: background abu (mis. `bg-gray-100`), teks `text-gray-600`, rounded-xl.
     - Ukuran: py-2 px-4, text-sm. Semua tab sama tinggi/align.
   - onClick setiap tab: set state `contentTab` ke nilai yang sesuai.

3. **Area aksi (action buttons)** – conditional  
   - Hanya ditampilkan jika `contentTab === "kelompok"`.
   - Tetap: div `px-4 pt-4 pb-3`, flex justify-between, tombol Tambah (Plus + "Tambah"), tombol Export TXT, Export CSV. Tidak ada perubahan class atau perilaku.

4. **Main content** – conditional per tab  
   - Wrapper tetap: `<div className="flex-1 overflow-y-auto px-4 pb-4">`.
   - **Jika `contentTab === "kelompok"`:**  
     Render blok yang sudah ada: conditional `!showAddForm && !showEditForm` → Search bar + Tabel kelompok + (di luar conditional) modal form dan semua dialog. Tidak mengubah struktur/JSX yang ada, hanya membungkus dengan condition `contentTab === "kelompok"`.
   - **Jika `contentTab === "riwayat"`:**  
     Tampilkan satu section konten Riwayat Aktivitas:
     - Satu tabel dalam card: `bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100`, `overflow-x-auto`, `table w-full text-xs`.
     - Thead: `bg-gradient-to-r from-amber-50 to-amber-100 border-b border-amber-200`.
     - Kolom: No, Tanggal, Aktivitas, Keterangan. Header cell: `px-3 py-2 text-left text-xs font-bold text-[#1e4070]`.
     - Tbody: minimal 3–5 baris mock data (tanggal, deskripsi aktivitas, keterangan). Satu baris empty state: "Belum ada riwayat aktivitas" jika array kosong.
     - Tidak ada search, tidak ada tombol Tambah/Edit/Hapus di fase ini.
   - **Jika `contentTab === "kunjungan"`:**  
     Satu section konten Data Kunjungan:
     - Tabel dengan style yang sama seperti Riwayat (card, thead amber-50/100).
     - Kolom: No, Tanggal Kunjungan, Lokasi/Tujuan, Keterangan. Header cell sama style.
     - Tbody: minimal 3–5 baris mock data. Empty state: "Belum ada data kunjungan".

### Data mock (dalam file yang sama)

- **Riwayat Aktivitas:** array of objects, mis. `{ id: string, tanggal: string, aktivitas: string, keterangan: string }`. Simpan di level komponen (useState atau konstanta).
- **Data Kunjungan:** array of objects, mis. `{ id: string, tanggalKunjungan: string, lokasiTujuan: string, keterangan: string }`. Sama, di level komponen.

### Modal form dan dialog (Kelompok Sahabat)

- Tetap hanya tampil saat `contentTab === "kelompok"` dan saat flow tambah/ubah/hapus (showAddForm, showEditForm, dialog-dialog). Tidak ada perubahan logic atau props; pastikan modal/dialog tidak di-render ketika user di tab lain (bisa dengan condition yang sudah implisit karena form hanya dibuka dari tab kelompok).

### Judul header

- Tetap "Kelompok Sahabat" (tidak diganti per tab).

### Import

- Tidak menambah dependency baru. Icon tambahan jika perlu (mis. History, MapPin untuk tab) boleh dari `lucide-react` yang sudah dipakai.

## Implementation Checklist

1. Di `KelompokSahabatScreen.tsx`, tambah state `contentTab` dengan tipe `"kelompok" | "riwayat" | "kunjungan"` dan nilai awal `"kelompok"`.

2. Di `KelompokSahabatScreen.tsx`, definisikan mock data untuk Riwayat Aktivitas: array minimal 3 item dengan field id, tanggal, aktivitas, keterangan (string).

3. Di `KelompokSahabatScreen.tsx`, definisikan mock data untuk Data Kunjungan: array minimal 3 item dengan field id, tanggalKunjungan, lokasiTujuan, keterangan (string).

4. Di `KelompokSahabatScreen.tsx`, tepat di bawah blok Header (setelah closing `</div>` header), sisipkan Tab bar: wrapper div dengan class `px-4 pt-3 pb-2`, di dalamnya tiga button tab (Kelompok Sahabat, Riwayat Aktivitas, Data Kunjungan) dengan style aktif/non-aktif berdasarkan `contentTab`, dan onClick set `contentTab` ke nilai yang sesuai.

5. Bungkus blok "Action Buttons Area" (Tambah + Export TXT/CSV) dengan condition: hanya render jika `contentTab === "kelompok"`.

6. Bungkus seluruh "Main Content" saat ini (search bar + tabel kelompok + conditional form) sehingga hanya di-render ketika `contentTab === "kelompok"`; sisipkan conditional untuk dua tab lainnya.

7. Di dalam area Main Content, tambah branch untuk `contentTab === "riwayat"`: render satu div wrapper, di dalamnya satu card (bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100) berisi tabel Riwayat Aktivitas (thead amber-50/100, kolom No, Tanggal, Aktivitas, Keterangan; tbody dari mock data; empty state jika kosong).

8. Di dalam area Main Content, tambah branch untuk `contentTab === "kunjungan"`: render satu div wrapper, di dalamnya satu card dengan style yang sama, tabel Data Kunjungan (kolom No, Tanggal Kunjungan, Lokasi/Tujuan, Keterangan; tbody dari mock data; empty state jika kosong).

9. Pastikan Add/Edit form modal dan semua AlertDialog tetap berada di level yang sama (bukan di dalam conditional tab) agar overlay dan dialog tetap berfungsi; logic pembukaan form/dialog hanya dari tab "kelompok", sehingga tidak perlu mengubah event handler.

10. Cek responsif: tab bar dan tabel scroll horizontal pada layar kecil; tidak ada class yang memecah layout.

## Risks / Catatan

- **Risiko:** Tab "Riwayat Aktivitas" dan "Data Kunjungan" belum punya CRUD/Export; ini sengaja (hanya tampil tabel mock). Nanti bisa ditambah tanpa mengubah pakem.
- **Konsistensi:** Semua tabel memakai thead `from-amber-50 to-amber-100` dan `text-[#1e4070]` agar satu pakem dengan tabel Kelompok Sahabat.
- **Deep link:** Bottom nav "Riwayat" saat ini tetap placeholder; tidak dalam scope plan ini untuk mengarahkan Riwayat ke Kelompok Sahabat dengan tab Riwayat Aktivitas.
