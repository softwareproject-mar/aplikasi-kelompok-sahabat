# Plan: Native splash screen — logo `a9f09459578db00c7836a671868c8acfde7f4d95.png`

## Context

- Splash **native** (Android/iOS saat cold start) saat ini memakai asset bawaan Capacitor (ikon biru di `android/.../drawable/splash.png` dan set `Splash` di iOS).
- Aset pilihan pengguna: `src/assets/a9f09459578db00c7836a671868c8acfde7f4d95.png` (persegi, latar putih, logo bundar).
- `capacitor.config.ts` tidak mengatur splash; perilaku ditentukan resource native + `styles.xml` / `LaunchScreen.storyboard`.

## Goal

- **Android:** Latar splash menampilkan logo tersebut **utuh di tengah**, latar putih penuh, **tanpa crop** yang memotong logo (hindari mengandalkan satu PNG full-screen yang di-stretch oleh window).
- **iOS:** Asset `Splash` diganti dengan gambar yang sama; `UIImageView` memakai mode yang **mempertahankan proporsi** (setara *aspect fit*), latar putih.
- Satu sumber desain: file di `src/assets/...` disalin ke resource native (duplikat file biner; bundler web tidak membaca folder `android/`/`ios/`).

## Detailed Specifications

### Android

1. **File baru bitmap**  
   - Path: `android/app/src/main/res/drawable/splash_logo.png`  
   - Isi: salinan biner identik dari `src/assets/a9f09459578db00c7836a671868c8acfde7f4d95.png`.

2. **File drawable XML baru**  
   - Path: `android/app/src/main/res/drawable/splash.xml`  
   - Isi: `layer-list` dengan:
     - Lapisan bawah: warna putih penuh (gunakan `@color/splash_background` atau setara).
     - Lapisan atas: `<bitmap android:gravity="center" android:src="@drawable/splash_logo" />`.

3. **Warna**  
   - Path: `android/app/src/main/res/values/colors.xml`  
   - Tambah `<color name="splash_background">#FFFFFF</color>` (atau gunakan `#FFFFFFFF` inline di layer-list jika tidak ingin menambah nama warna — prefer satu entri `splash_background` untuk konsistensi).

4. **Hapus** file lama `android/app/src/main/res/drawable/splash.png` agar tidak bentrok nama dengan `splash.xml` (`@drawable/splash` harus merujuk ke XML).

5. **Tidak mengubah** `styles.xml` item `android:background` — tetap `@drawable/splash` (sekarang resolve ke `splash.xml`).

6. **Opsional:** Jika `logo_obormas.png` redundan dengan `splash_logo.png`, tidak wajib dihapus di task ini (hindari scope luas); hanya sentuh splash.

### iOS

1. **Ganti isi asset Splash**  
   - Folder: `ios/App/App/Assets.xcassets/Splash.imageset/`  
   - File yang ada per `Contents.json`: `splash-2732x2732-2.png` (1x), `splash-2732x2732-1.png` (2x), `splash-2732x2732.png` (3x).  
   - Tindakan: **overwrite** ketiga file tersebut dengan salinan biner dari `src/assets/a9f09459578db00c7836a671868c8acfde7f4d95.png` (isi sama untuk ketiga nama file agar tidak perlu mengubah `Contents.json`).  
   - Catatan: untuk produksi jangka panjang bisa diganti dengan ekspor resolusi berbeda; untuk plan ini cukup satu sumber disalin ke tiga nama.

2. **Launch screen — hindari crop**  
   - Path: `ios/App/App/Base.lproj/LaunchScreen.storyboard`  
   - Pada `imageView` id `snD-IY-ifK`: ubah `contentMode` dari `scaleAspectFill` menjadi **`scaleAspectFit`**.  
   - Pastikan `backgroundColor` tetap putih (`systemBackgroundColor` sudah putih di light mode — acceptable).

3. **Metadata storyboard (opsional):**  
   - Elemen `<image name="Splash" width="..." height="..."/>` di `<resources>` boleh disesuaikan ke dimensi pixel aktual file (bukan wajib untuk build).

### Verifikasi pasca-sinkronisasi

- Jalankan `npx cap sync` (atau script `pnpm cap:sync` / `npm run cap:sync` sesuai `package.json`) setelah mengubah resource native.
- Uji **Android** emulator/device dan **iOS** simulator/device: splash menampilkan logo Obor Mas, tidak terpotong, proporsi benar.

## Risks / Catatan

- **Dark mode iOS:** `systemBackgroundColor` gelap di dark mode bisa kontras dengan logo putih; jika perlu splash selalu putih, ganti ke `whiteColor` eksplisit di storyboard (bisa jadi item follow-up).
- **Kualitas iOS:** satu PNG untuk 1x/2x/3x cukup untuk MVP; untuk App Store polish bisa diganti ukuran terpisah nanti.
- **Capacitor regenerate:** `cap sync` atau plugin yang menimpa asset splash — setelah sync, cek ulang jika template Capacitor menulis ulang file (jarang jika tidak menjalankan `cap add` dari nol).

## Implementation Checklist

1. Salin `src/assets/a9f09459578db00c7836a671868c8acfde7f4d95.png` → `android/app/src/main/res/drawable/splash_logo.png`.
2. Tambah `splash_background` putih di `android/app/src/main/res/values/colors.xml`.
3. Buat `android/app/src/main/res/drawable/splash.xml` (`layer-list` putih + bitmap `splash_logo` gravity center).
4. Hapus `android/app/src/main/res/drawable/splash.png` (bawaan Capacitor).
5. Overwrite `ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732-2.png` dengan salinan file aset yang sama.
6. Overwrite `ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732-1.png` dengan salinan file aset yang sama.
7. Overwrite `ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png` dengan salinan file aset yang sama.
8. Edit `ios/App/App/Base.lproj/LaunchScreen.storyboard`: set `contentMode` imageView ke `scaleAspectFit`.
9. Jalankan `npm run cap:sync` (atau setara) dari root proyek UI.
10. Verifikasi manual splash di Android dan iOS.
