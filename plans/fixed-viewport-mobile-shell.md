# Plan: Fixed viewport + uniform scale (mobile shell)

## Context

- Aplikasi Vite + React memakai pola shell berulang: wrapper luar `min-h-dvh items-center justify-center bg-gray-900` dan kolom dalam `w-full max-w-sm h-dvh max-h-dvh flex-col overflow-hidden`.
- Lebar efektif = `min(100vw, 24rem)` dan tinggi = `dvh`, sehingga **proporsi header–konten–footer** berubah antar perangkat; ilustrasi dan teks terasa “kepanjangan / kependekan” dibanding satu referensi (mis. preview DevTools).
- Kebutuhan: **satu ukuran referensi** seperti screenshot “bersih”, **tidak terpotong**, **tidak membesar tidak wajar** di layar besar — dengan **scale seragam** + letterbox.

## Goal

- Merender konten aplikasi dalam **kanvas berukuran tetap** (lebar × tinggi desain), lalu **skala `min(availableW/W, availableH/H, 1)`** agar seluruh kanvas selalu masuk viewport (tidak clip).
- Memusatkan kanvas di latar `bg-gray-900`; sisa ruang = letterbox.
- Menerapkan pola yang sama ke **semua layar** yang saat ini memakai shell mobile di atas (auth, splash, dashboard).

## Detailed Specifications

### Konstanta referensi

- File baru: `src/app/constants/appDesignViewport.ts`
- Export named constants (nilai exact):
  - `APP_DESIGN_WIDTH_PX = 390`
  - `APP_DESIGN_HEIGHT_PX = 844`
- Alasan: 390×844 adalah ukuran logis umum (mis. setara iPhone 12/13); mendekati preview mobile di Chrome dan masih proporsional dengan desain strip kuning + ilustrasi. **Tidak mengubah** nilai ini kecuali disepakati ulang (satu sumber kebenaran).

### Komponen shell

- File baru: `src/app/components/AppViewportFrame.tsx`
- Export: `AppViewportFrame` dengan props:
  - `children: React.ReactNode`
  - `className?: string` — opsional, diterapkan pada **inner root** (kanvas 390×844) untuk `bg-*` / gradient jika perlu (default tidak memaksa warna).
- Perilaku:
  - Wrapper luar: `flex min-h-dvh w-full items-center justify-center overflow-hidden bg-gray-900` (setara perilaku sekarang).
  - State/ref: `scale` angka float, dihitung ulang saat `resize` dan `window.visualViewport` `resize` (jika ada).
  - Perhitungan area tersedia: `width = window.innerWidth`, `height = window.innerHeight` (atau `visualViewport.width/height` jika tersedia, prioritas untuk mobile browser).
  - `scale = Math.min(availableWidth / APP_DESIGN_WIDTH_PX, availableHeight / APP_DESIGN_HEIGHT_PX, 1)` — **wajib** factor ketiga `1` agar di layar besar tidak “kegedean”.
  - Struktur DOM (konsep): container luar berukuran `width: designW * scale`, `height: designH * scale`, `shrink-0`; di dalamnya satu child berukuran tetap `designW` × `designH` dengan `transform: scale(scale)`, `transformOrigin: 'top left'`, posisi `top: 0; left: 0` (mis. `absolute` di dalam container `relative`), isi child = `flex flex-col h-full w-full overflow-hidden` + `children`.
  - Pastikan **tidak ada scroll horizontal** di `body` karena scale (outer `overflow-hidden`).

### Penyesuaian tiap layar (inner column)

- Hapus dari tiap file berikut: wrapper luar `flex min-h-dvh items-center justify-center bg-gray-900` dan inner `max-w-sm` + `h-dvh` / `max-h-dvh` yang setara — diganti membungkus isi dengan `<AppViewportFrame>...</AppViewportFrame>`.
- Root dalam frame: `className` memakai `flex h-full w-full flex-col overflow-hidden` plus kelas background yang sebelumnya ada pada inner (mis. `bg-gradient-to-b from-white to-gray-50` atau `bg-white`).
- **LoginScreen.tsx**: struktur tiga zona (header, ilustrasi, kartu) tetap; hilangkan ketergantungan tinggi viewport langsung — zona tengah tetap `flex-1 min-h-0`; ilustrasi tetap `object-contain` di dalam ruang tetap 390×844.
- **LoginFormScreen.tsx**: sama seperti LoginScreen untuk shell; form card tetap `flex-shrink-0` atau scroll internal jika konten melebihi (lihat catatan Register).
- **WelcomeSplashScreen.tsx**: konten di dalam frame penuh; pastikan `h-full` pada rantai flex.
- **MainDashboard.tsx**: shell luar diganti `AppViewportFrame`; kolom putih dalam frame `h-full w-full`; area scroll tengah tetap `flex-1 min-h-0 overflow-y-auto`.
- **ForgotPasswordScreen.tsx**, **CreateNewPasswordScreen.tsx**, **RegisterScreen.tsx**, **PasswordResetSuccessScreen.tsx**, **ResetPasswordScreen.tsx**: sama — bungkus dengan `AppViewportFrame`; pastikan konten panjang memakai **`flex-1 min-h-0 overflow-y-auto`** pada area konten utama agar **tidak keluar dari 844px** dan tidak terpotong tanpa scroll.
- **Tidak mengubah** logic bisnis, API, atau state hanya karena shell.

### Tipografi header (konsistensi dengan dashboard)

- Pada **LoginScreen.tsx** dan **LoginFormScreen.tsx**, setelah berada dalam kanvas tetap, samakan gaya judul/subtitle header dengan **MainDashboard** (mis. `text-xl` + `text-[13px]` pada subtitle, tanpa `clamp`/`vw` pada header) agar **satu sumber persepsi ukuran** di dalam frame 390px.

### Risiko / Catatan

- **Teks lebih kecil** di HP sangat pendek: wajar karena `scale < 1`; tidak clip.
- **Safe area notch**: v1 memakai inner window/visualViewport; jika perlu jarak tambahan, bisa iterasi dengan mengurangi `availableWidth/Height` (tidak wajib di checklist v1 kecuali QA menemukan overlap).
- **Register / form panjang**: wajib verifikasi scroll internal agar tombol tetap dapat dijangkau.
- **Performance**: listener resize cukup ringan; gunakan `requestAnimationFrame` throttle opsional jika terasa perlu (boleh ditunda).

## Implementation Checklist

1. Buat file `src/app/constants/appDesignViewport.ts` berisi `APP_DESIGN_WIDTH_PX` dan `APP_DESIGN_HEIGHT_PX` sesuai spesifikasi.
2. Buat `src/app/components/AppViewportFrame.tsx` dengan logika scale, struktur DOM wrapper + transformed inner, dan props `children` + `className` opsional pada inner root.
3. Refactor `src/app/components/LoginScreen.tsx`: ganti shell luar/dalam dengan `AppViewportFrame`, inner `h-full w-full flex flex-col overflow-hidden`, pertahankan isi tiga zona; selaraskan class tipografi header dengan MainDashboard.
4. Refactor `src/app/components/LoginFormScreen.tsx` sama seperti item 3 (termasuk tipografi header).
5. Refactor `src/app/components/WelcomeSplashScreen.tsx` agar memakai `AppViewportFrame` dan `h-full` pada rantai layout.
6. Refactor `src/app/components/MainDashboard.tsx` agar memakai `AppViewportFrame`; pertahankan scroll area `flex-1 min-h-0 overflow-y-auto`.
7. Refactor `src/app/components/ForgotPasswordScreen.tsx` shell ke `AppViewportFrame`; pastikan area form/konten utama `flex-1 min-h-0 overflow-y-auto` bila konten bisa melebihi tinggi desain.
8. Refactor `src/app/components/CreateNewPasswordScreen.tsx` seperti item 7.
9. Refactor `src/app/components/RegisterScreen.tsx` seperti item 7 (prioritas QA scroll).
10. Refactor `src/app/components/PasswordResetSuccessScreen.tsx` seperti item 7.
11. Refactor `src/app/components/ResetPasswordScreen.tsx` seperti item 7.
12. Jalankan build/dev lokal, uji manual: lebar sempit/panjang di DevTools, orientasi portrait, dan satu layar pasca-login untuk memastikan tidak ada clip dan scale ≤ 1 di desktop.
