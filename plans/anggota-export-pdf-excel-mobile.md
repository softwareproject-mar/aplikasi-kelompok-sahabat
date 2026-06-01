# Plan: Anggota Export PDF/Excel Mobile

## Context
- Modul `Anggota` sudah memiliki tombol export PDF/Excel di `src/app/components/MemberDataScreen.tsx`.
- Export saat ini memanggil `exportToPdf` dan `exportToExcel` dari `src/services/exportService.ts`.
- Implementasi export masih browser-oriented (`doc.save`, `XLSX.writeFile`) sehingga tidak konsisten pada WebView app ter-install.
- Export Excel saat ini bergantung pada template `"/templates/Template-ekspor.xlsx"` yang belum ada di project.
- Feedback export memakai `sonner` toast, tetapi root app belum memasang komponen toaster sehingga sukses/gagal tidak terlihat.

## Goal
- Export PDF/Excel pada modul `Anggota` menghasilkan file nyata dan bisa dibuka/dibagikan di HP Android/iOS.
- User mendapatkan feedback status export yang terlihat jelas (success/error/loading).
- Solusi tetap kompatibel untuk web (browser) dan native (Capacitor).

## Detailed Specifications
- **File:** `src/services/exportService.ts`
  - Tambahkan mode eksekusi berdasarkan platform (`Capacitor.isNativePlatform()`).
  - Hapus dependency template Excel dari path statis `"/templates/Template-ekspor.xlsx"` untuk flow `Anggota`; workbook dibuat langsung dari headers + rows.
  - Tambahkan fungsi builder:
    - `buildExcelArrayBuffer(moduleName, headers, rows): ArrayBuffer`
    - `buildPdfBlob(moduleName, headers, rows): Blob`
  - Tambahkan fungsi penyimpanan native:
    - `saveFileNative(filename, mimeType, base64Data): Promise<void>`
  - Gunakan plugin Capacitor untuk native file handling:
    - `@capacitor/filesystem` untuk write file ke `Directory.Documents` (atau fallback `Directory.Data`).
    - `@capacitor/share` untuk membuka share sheet setelah file dibuat agar user bisa simpan/buka file.
  - Pertahankan fallback web:
    - PDF tetap `doc.save(...)`.
    - Excel tetap download via `Blob + a.click()` (bukan template fetch).
  - Ubah contract fungsi export agar melempar error yang jelas saat gagal write/share.

- **File:** `src/app/components/MemberDataScreen.tsx`
  - Pertahankan handler `handleExportPDF` dan `handleExportExcel`.
  - Saat export berjalan:
    - tombol export disabled via `isExporting` (sudah ada, dipertahankan).
  - Tangkap error export dan tampilkan pesan user-friendly yang spesifik (`formatApiErrorMessage` tidak wajib; cukup string error dari exportService).
  - Pastikan data yang diexport hanya data yang tampil saat ini (`members`) sesuai behavior sekarang.

- **File:** `src/main.tsx`
  - Pasang komponen toaster global dari `src/app/components/ui/sonner.tsx` agar `toast.success/error` terlihat.
  - Letakkan toaster sekali di root render tree.

- **File:** `package.json`
  - Tambahkan dependency jika belum ada:
    - `@capacitor/filesystem`
    - `@capacitor/share`

- **File/Command (environment sync):**
  - Jalankan `npx cap sync android`
  - Jalankan `npx cap sync ios`
  - Tujuan: plugin native export ikut tersinkron ke project native.

## Implementation Checklist
1. Tambahkan dependency `@capacitor/filesystem` dan `@capacitor/share` pada `package.json`.
2. Refactor `src/services/exportService.ts` untuk menghapus ketergantungan `TEMPLATE_URL` pada flow Excel.
3. Implement `buildExcelArrayBuffer(...)` di `exportService` untuk membentuk workbook langsung dari data runtime.
4. Implement `buildPdfBlob(...)` di `exportService` untuk menghasilkan blob PDF dari data runtime.
5. Implement util konversi `Blob/ArrayBuffer -> base64` di `exportService`.
6. Implement `saveFileNative(...)` di `exportService` menggunakan `Filesystem.writeFile(...)`.
7. Implement native share/open flow di `exportService` menggunakan `Share.share(...)` setelah file berhasil ditulis.
8. Tambahkan branch logic platform (`native` vs `web`) di `exportToExcel(...)`.
9. Tambahkan branch logic platform (`native` vs `web`) di `exportToPdf(...)`.
10. Pastikan `exportToExcel(...)` mengembalikan error jelas saat proses build/write/share gagal.
11. Pastikan `exportToPdf(...)` mengembalikan error jelas saat proses build/write/share gagal.
12. Review `src/app/components/MemberDataScreen.tsx` agar `handleExportPDF` tetap guard data kosong dan toggle `isExporting` konsisten.
13. Review `src/app/components/MemberDataScreen.tsx` agar `handleExportExcel` tetap guard data kosong dan toggle `isExporting` konsisten.
14. Tambahkan toaster global di `src/main.tsx` menggunakan komponen dari `src/app/components/ui/sonner.tsx`.
15. Jalankan `npm run build` untuk verifikasi compile setelah refactor export anggota.
16. Jalankan `npx cap sync android` agar plugin export native tersinkron.
17. Jalankan `npx cap sync ios` agar plugin export native tersinkron.
18. Uji manual di Android device: export PDF Anggota dan pastikan share sheet/file muncul.
19. Uji manual di Android device: export Excel Anggota dan pastikan share sheet/file muncul.
20. Uji manual di iOS device: export PDF Anggota dan pastikan share sheet/file muncul.
21. Uji manual di iOS device: export Excel Anggota dan pastikan share sheet/file muncul.
22. Validasi fallback web: export PDF Anggota tetap terdownload di browser.
23. Validasi fallback web: export Excel Anggota tetap terdownload di browser.

## Risks / Catatan
- Perbedaan perilaku `Directory.Documents` pada Android/iOS dapat memerlukan fallback direktori.
- Share sheet bisa berbeda antar device; ini expected behavior native.
- Jika file terlalu besar, proses base64 conversion dapat menambah memory usage; perlu jaga ukuran dataset export.
- Setelah berhasil di `Anggota`, pattern yang sama bisa direplikasi ke modul lain agar konsisten.
