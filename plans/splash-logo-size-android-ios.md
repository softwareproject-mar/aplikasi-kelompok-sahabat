# Plan: Memperbesar logo splash screen (Android + iOS)

## Context

- **Android:** Logo ditentukan oleh `splash.xml` (layer-list) dengan `android:width` / `android:height` = `@dimen/splash_logo_size` (saat ini **144dp**). Drawable `splash_logo_inset` membungkus PNG dengan inset **20dp** per sisi, sehingga artwork terlihat lebih kecil dari kotak.
- **iOS:** `LaunchScreen.storyboard` memakai `UIImageView` gambar `Splash` dengan constraint lebar = **0.32** × lebar root view, tinggi = lebar (persegi), `scaleAspectFit`.
- Tujuan: logo tampil **sedikit lebih besar** di kedua platform, tanpa mengganti aset PNG unless necessary.

## Goal

- Menaikkan ukuran tampilan logo splash secara terukur di **Android** dan **iOS**.
- Tetap persegi, tetap di tengah; tidak mengubah warna latar atau nama resource.

## Detailed Specifications

### Android

| File | Perubahan |
|------|-----------|
| `android/app/src/main/res/values/dimens.xml` | Ubah `<dimen name="splash_logo_size">144dp</dimen>` menjadi **`180dp`**. |
| `android/app/src/main/res/drawable/splash_logo_inset.xml` | Ubah keempat atribut `android:insetLeft`, `insetRight`, `insetTop`, `insetBottom` dari **`20dp`** menjadi **`14dp`**. |

**Alur efek:** Kotak logo membesar (144→180 dp ≈ +25%); inset sedikit dikurangi sehingga artwork memakai area kotak lebih penuh — keduanya mendukung “sedikit lebih besar” tanpa lonjong.

### iOS

| File | Perubahan |
|------|-----------|
| `ios/App/App/Base.lproj/LaunchScreen.storyboard` | Pada constraint `cw-splash-03` (`firstAttribute="width"` ke superview `width`), ubah `multiplier` dari **`0.32`** menjadi **`0.40`**. Constraint lain (`centerX`, `centerY`, `height = width`) tidak diubah. |

**Catatan:** `rect key="frame"` di storyboard mungkin masih angka lama di XML; Xcode akan menghitung ulang dari constraint; tidak perlu mengedit `rect` manual kecuali ingin sinkron dengan preview IDE (opsional).

### Tidak diubah

- `splash.xml`, `colors.xml`, `Splash.imageset` / PNG filenames, `Info.plist`, Gradle, `project.pbxproj`.
- Tidak menjalankan `npx cap sync` di plan ini (biarkan developer sesuai alur build mereka); verifikasi dengan build/run di Android Studio & Xcode.

## Implementation Checklist

1. Edit `android/app/src/main/res/values/dimens.xml`: set `splash_logo_size` ke **`180dp`**.
2. Edit `android/app/src/main/res/drawable/splash_logo_inset.xml`: set keempat inset ke **`14dp`**.
3. Edit `ios/App/App/Base.lproj/LaunchScreen.storyboard`: ubah multiplier constraint lebar imageView dari **`0.32`** ke **`0.40`** (id `cw-splash-03`).
4. Build/run: Android (cold start lihat splash), iOS Simulator/device (cold start lihat Launch Screen).
5. Opsional: jika logo terasa terlalu besar di tablet / foldable, pertimbangkan folder `values-sw600dp` / variant iOS terpisah (di luar scope implementasi ini).

## Risks / Catatan

- **Perangkat kecil:** Lebar relatif lebih besar bisa mendekati tepi; 0.40 masih umum aman untuk phone portrait; uji di layar pendek.
- **Android + iOS tidak identik piksel:** Proporsi mirip (keduanya membesar ~25–30%); fine-tuning bisa dilakukan per-platform tanpa menyentuh aset.
- `splash_logo_inset` dikurangi: jika PNG punya artefak di tepi, bisa terlihat sedikit lebih “full bleed”; jika bermasalah, revert hanya inset atau naikkan sedikit (mis. 16dp).
