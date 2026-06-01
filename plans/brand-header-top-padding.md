# Plan: Padding atas header kuning (semua layar)

## Context

- Header kuning memakai kelas global `.app-brand-screen-header` di `src/styles/theme.css`.
- Saat ini: `padding-top: calc(env(safe-area-inset-top, 0px) + 0.5rem);` dan `padding-bottom: 0.5rem`.
- Di browser / emulator tanpa safe area, bagian konstan atas hanya **0.5rem (~8px)**, sehingga logo dan teks terasa mepet ke atas.
- Kelas ini dipakai di Beranda, CRUD, auth, profil, dll.; satu perubahan CSS mencakup **semua** layar yang diminta user.

## Goal

- Menambah “napas” di **atas** header kuning secara konsisten di seluruh app (isi header terasa turun sedikit).
- Tetap menghormati **safe area** (notch / status bar) di perangkat nyata.

## Detailed Specifications

| Item | Detail |
|------|--------|
| **File** | `src/styles/theme.css` |
| **Selector** | `.app-brand-screen-header` (blok yang sudah ada, baris ~63–73) |
| **Perubahan** | Ganti suku kedua pada `padding-top`: dari `+ 0.5rem` menjadi `+ 1rem` (tetap memakai `env(safe-area-inset-top, 0px)` sebagai suku pertama). |
| **Tidak diubah** | `padding-bottom`, gradient, `overflow`, dekorasi di JSX, komponen individual. |

**Nilai:** `1rem` (~16px) tambahan di atas safe area = penambahan ~8px dibanding sekarang; cukup “agak turun” tanpa membesarkan strip berlebihan. Jika setelah uji visual ingin lebih halus, tuning hanya pada angka rem ini (bukan struktur).

## Implementation Checklist

1. Buka `src/styles/theme.css` dan temukan rule `.app-brand-screen-header`.
2. Ubah properti `padding-top` menjadi: `calc(env(safe-area-inset-top, 0px) + 1rem);` (ganti hanya bagian `0.5rem` → `1rem`).
3. Simpan file; verifikasi visual di Beranda dan satu layar modul (mis. Anggota) di mobile viewport / devtools.
4. (Opsional) Jalankan `npm run build` bila ingin memastikan tidak ada regressi build.

## Risks / Catatan

- **Dampak luas:** Semua pemakaian `app-brand-screen-header` ikut berubah — sesuai requirement “semuanya”.
- **Perangkat dengan notch:** Suku `safe-area-inset-top` tetap utama; penambahan rem hanya menambah ruang di bawah area sistem.
