# Plan: Header brand layar (strip kuning) — compact & verifikasi

## Context

- Header layar memakai class global **`.app-brand-screen-header`** di `src/styles/theme.css`.
- Class ini dipakai di banyak komponen (login, register, dashboard, layar data, dll.).
- Kebutuhan UX: area gradient kuning/oranye **tidak** memanjang ke bawah berlebihan; tinggi strip mengikuti konten (logo + teks judul/subjudul), bukan `min-height` besar.
- Status kode saat ini: **`min-height` pada `.app-brand-screen-header` telah dihapus**; padding atas memakai `calc(env(safe-area-inset-top, 0px) + 0.375rem)`; padding bawah `0.375rem`.
- Komentar di `LoginScreen.tsx` dan `LoginFormScreen.tsx` sudah diselaraskan (tidak lagi menyebut strip “tetap tinggi”).

## Goal

- Memastikan strip header terlihat **rapat dan proporsional** di perangkat nyata (termasuk notch / status bar).
- Menjaga **satu sumber kebenaran** di `theme.css` agar konsisten antar layar.
- Mendefinisikan langkah **verifikasi** dan **opsi perbaikan** jika ada edge case (terlalu mepet, atau ingin beda tinggi hanya untuk subset layar).

## Detailed Specifications

### File & simbol

| Area | Path | Catatan |
|------|------|--------|
| Gaya header layar | `src/styles/theme.css` | Selector `.app-brand-screen-header` |
| Layar login form | `src/app/components/LoginFormScreen.tsx` | Root header: `className="app-brand-screen-header shadow-md"` |
| Layar login welcome | `src/app/components/LoginScreen.tsx` | Sama |
| Konsumsi lain | `src/app/components/*.tsx` (banyak file) | Semua yang mengimpor / memakai `app-brand-screen-header` |

### Perilaku yang diharapkan (spesifikasi)

1. **Tinggi strip** ≈ tinggi baris konten (logo `w-14 h-14` + blok teks) ditambah padding vertikal kecil, **tanpa** ruang kuning kosong besar di bawah teks.
2. **Safe area**: area di bawah status bar / notch tidak tertabrak konten; padding atas mengikuti `safe-area-inset-top`.
3. **Overflow dekorasi**: lingkaran dekoratif tetap tidak merusak layout (`overflow: hidden` pada header tetap).
4. **Tidak mengubah** ukuran font judul/subjudul atau ukuran logo kecuali ada keputusan produk terpisah (di luar plan ini).

### Opsi perbaikan (hanya jika hasil uji kurang pas)

- **Opsi A — Penyetelan padding saja**: ubah `0.375rem` atas/bawah menjadi `0.5rem` pada satu atau kedua sisi di `.app-brand-screen-header`.
- **Opsi B — Lantai tinggi minimum**: jika di perangkat tertentu header terasa terlalu pendek, tambahkan `min-height` **kecil** (nilai dipilih setelah uji visual, contoh rentang diskusi: ~`4rem`–`4.5rem`) tanpa kembali ke `8rem`.
- **Opsi C — Varian khusus layar**: introduksi class sekunder (mis. `app-brand-screen-header--compact` atau `--tall`) dan terapkan hanya di layar tertentu; default tetap seperti baseline plan ini.

## Implementation Checklist (file plan)

1. [ ] Verifikasi visual di **browser** (viewport mobile) untuk `LoginFormScreen` dan `LoginScreen`.
2. [ ] Verifikasi di **build native** (Android dan/atau iOS) dengan perangkat atau emulator ber-notch: konten tidak tertutup status bar; strip tidak “kosong” panjang ke bawah.
3. [ ] Spot-check **3 layar non-login** yang memakai `app-brand-screen-header` (mis. dashboard, satu layar data, register) untuk konsistensi.
4. [ ] Jika terlalu mepet: terapkan **Opsi A** (naikkan padding di `theme.css` saja).
5. [ ] Jika terlalu pendek/aneh di perangkat tertentu: terapkan **Opsi B** atau **Opsi C** sesuai keputusan setelah uji.

## Risks / Catatan

- Perubahan `.app-brand-screen-header` bersifat **global**; semua layar yang memakai class ini ikut berubah.
- Tanpa `min-height`, pada konten header yang suatu saat lebih tinggi (mis. teks multi-line jika `whitespace-nowrap` dihapus di masa depan), strip akan otomatis memanjang — itu perilaku yang diinginkan untuk plan ini.
- Warna status bar native (Android `colors.xml`) tetap harus selaras dengan brand orange; plan ini tidak mengubah native config.
