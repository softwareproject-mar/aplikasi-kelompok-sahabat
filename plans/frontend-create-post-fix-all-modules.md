# Plan: Frontend Create POST Fix All Modules

## Context
- Create flow di beberapa modul frontend gagal terlihat sukses meskipun request POST ke backend bisa berhasil (contoh status 201).
- Response create dari backend (Laravel JsonResource) berpotensi berbentuk wrapped object (`{ data: {...} }`) sementara beberapa service frontend memetakan langsung sebagai DTO flat.
- Beberapa mapper memakai fallback `crypto.randomUUID()` yang error di runtime browser tertentu (`crypto.randomUUID is not a function`) dan menghentikan flow UI setelah submit.
- Error create saat gagal validasi/constraint backend belum selalu terlihat jelas di UI, sehingga user melihat gejala "klik simpan tidak terjadi apa-apa".

## Goal
- Menstabilkan seluruh flow create frontend lintas modul agar:
- Response create dari backend ter-handle konsisten (wrapped maupun flat).
- Tidak ada crash runtime karena `crypto.randomUUID`.
- User mendapat feedback error submit yang jelas di form modul create.

## Detailed Specifications
- Create helper util baru untuk normalisasi response resource:
  - File: `src/lib/apiResource.ts`
  - Function:
    - `unwrapApiResource<T>(input: unknown): T`
    - `toSafeClientId(parts: Array<string | null | undefined>): string`
  - Spesifikasi:
    - `unwrapApiResource` mengembalikan `input.data` jika object berisi key `data` berbentuk object; jika tidak, kembalikan object asli.
    - `toSafeClientId` mengembalikan kombinasi kandidat id non-kosong; bila kosong semua, fallback ke string aman berbasis `Date.now()` + `Math.random()` (tanpa `crypto.randomUUID`).

- Update service create/update yang memetakan single resource DTO:
  - File:
    - `src/services/dataAoService.ts`
    - `src/services/dataLoService.ts`
    - `src/services/dataPengelolaService.ts`
    - `src/services/ketuaKsService.ts`
    - `src/services/sekretarisKsService.ts`
    - `src/services/dataJlhKeluargaService.ts`
    - `src/services/dataPenghasilanService.ts`
    - `src/services/kelSahService.ts`
    - `src/services/anggotaService.ts` (jika ada mapping create/update ke item tunggal)
  - Perubahan:
    - Gunakan `unwrapApiResource<TDto>` sebelum `mapDtoToItem`.
    - Ganti fallback id dari `crypto.randomUUID()` ke `toSafeClientId(...)`.
    - Pertahankan mapping list/pagination existing (`response.data.map(...)`) agar tidak mengubah behavior index/list.

- Update komponen modul create agar error submit terlihat:
  - File:
    - `src/app/components/AODataScreen.tsx`
    - `src/app/components/LODataScreen.tsx`
    - `src/app/components/DataPengelolaScreen.tsx`
    - modul create lain yang sudah punya `const [error, setError]` namun belum dirender.
  - Perubahan:
    - Render banner error di area form/dialog submit saat `error` terisi.
    - Clear error saat form dibuka ulang/submit baru.
    - Tetap gunakan alur dialog konfirmasi sukses yang sekarang.

- Tidak mengubah contract backend atau struktur endpoint API:
  - Tetap pakai `apiFetch` existing.
  - Tidak mengubah route, auth, atau payload key backend.

## Implementation Checklist
1. Buat file util `src/lib/apiResource.ts` berisi `unwrapApiResource` dan `toSafeClientId`.
2. Refactor `src/services/dataAoService.ts` agar `createAo/updateAo` memakai `unwrapApiResource`, serta fallback id di mapper memakai `toSafeClientId`.
3. Refactor `src/services/dataLoService.ts` agar `createLo/updateLo` memakai `unwrapApiResource`, serta fallback id di mapper memakai `toSafeClientId`.
4. Refactor `src/services/dataPengelolaService.ts` agar `createDataPengelola` memakai `unwrapApiResource`, serta fallback id mapper memakai `toSafeClientId`.
5. Refactor service create/update modul lain yang memetakan single resource DTO (`ketuaKs`, `sekretarisKs`, `dataJlhKeluarga`, `dataPenghasilan`, `kelSah`, `anggota` bila relevan) untuk pola unwrap yang sama.
6. Tambahkan tampilan error submit pada `AODataScreen` di popup form/confirm agar pesan backend tampil ke user.
7. Tambahkan tampilan error submit pada `LODataScreen` di popup form/confirm agar pesan backend tampil ke user.
8. Tambahkan tampilan error submit pada `DataPengelolaScreen` dan screen create lain yang punya state error tetapi belum ditampilkan.
9. Validasi cepat seluruh flow create di dev (`npm run dev`) untuk minimal AO, LO, Pengelola: cek response 201/422 dan pastikan UI menampilkan success/error dengan benar.
10. Jalankan pengecekan linter untuk file yang diubah dan rapikan error yang muncul akibat perubahan.

## Risks / Catatan
- Risiko utama adalah salah unwrap pada endpoint list; mitigasi: unwrap hanya diterapkan pada response single resource (create/update/show), bukan paginated list.
- Perbedaan format response antar endpoint dapat terjadi; helper unwrap harus defensif dan tidak memaksa struktur.
- Perubahan fallback id hanya untuk identifier client-side sementara; tidak boleh dipakai sebagai pengganti primary key backend.
