Revisi Popup Form Tambah Anggota
Posisi & Layout Popup

Popup form harus berada di dalam area layar mobile dan tidak boleh keluar frame.

Aturan:

Popup tampil center di layar dengan overlay gelap transparan.

Lebar popup maksimal 90–92% dari lebar layar.

Tinggi popup maksimal 80–85% dari tinggi layar.

Jika field banyak, isi popup scroll vertical (kontennya yang scroll, bukan pop-upnya keluar layar).

Tombol aksi di bawah (Batal & Simpan) dibuat sticky (tetap di bawah) agar selalu terlihat saat scroll.

Struktur Popup

Popup dibagi menjadi 3 bagian:

Header popup

Body form (scrollable)

Footer tombol (sticky)

Header Popup (Konsisten)

Header popup mengikuti style yang konsisten dengan UI aplikasi:

Background kuning/emas

Judul di kiri: Tambah Anggota

Tombol tutup X di kanan (atau bisa pakai back icon, tapi konsisten)

Header popup tidak boleh terlalu tinggi, cukup seperti app bar.

Body Form (Scrollable)

Semua field berada di body dan bisa discroll:

No Anggota (minimal 3 karakter + dropdown hasil pencarian)

Nama (otomatis terisi)

ID KS (ketik/pilih dropdown)

ID LO (ketik/pilih dropdown)

ID AO (ketik/pilih dropdown)

ID KS Asal (ketik/pilih dropdown)

Tanggal MTS (date picker)

Tahun Aktif (year picker)

Tanggal JA (date picker)

Footer Tombol (Sticky)

Di bagian bawah popup:

Tombol Batal (secondary)

Tombol Simpan (primary)

Kondisi tombol:

Simpan nonaktif (abu-abu) jika data belum lengkap/invalid

Simpan aktif jika field wajib sudah valid

Footer selalu terlihat walaupun form discroll.

Standarisasi Header & Back Navigation (Wajib Sama)
Semua halaman (Beranda, Profil, Lupa Kata Sandi, Daftar, Anggota) harus memakai header yang sama:

Mengikuti safe area status bar (jam/baterai)

Tinggi header konsisten

Back icon bentuk & ukuran sama

Judul posisi sama (center)

Halaman yang memakai back navigation:

Lupa Kata Sandi

Daftar Akun

Data Anggota

Halaman form (Tambah/Edit) jika dibuat halaman terpisah

Back icon di kiri, judul di tengah, padding konsisten.