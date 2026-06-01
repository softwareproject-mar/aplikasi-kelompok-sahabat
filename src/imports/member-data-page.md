Halaman Anggota

Ketika pengguna menekan ikon Anggota pada halaman Beranda, sistem akan menampilkan halaman Data Anggota.

Halaman ini digunakan untuk melihat, menambah, mengubah, menghapus, dan mengekspor data anggota.

Header Halaman

Di bagian atas halaman tampilkan:

Judul Halaman
Data Anggota

Di sisi kanan header terdapat beberapa tombol aksi:

Tambah Anggota

Export PDF

Export Excel

Gunakan ikon kecil pada setiap tombol agar lebih mudah dikenali.

Area Pencarian (Opsional)

Di bawah header dapat ditambahkan kolom pencarian.

Placeholder:

Cari nomor anggota atau nama anggota

Fungsi ini hanya membantu pengguna mencari data tanpa mengubah struktur tabel utama.

Tabel Data Anggota

Data anggota ditampilkan dalam bentuk tabel.

Kolom tabel terdiri dari:

No

No Anggota

Nama

ID Ketua

ID LO

ID AO

Aksi

Gunakan desain tabel yang rapi dengan:

header tabel yang jelas

jarak antar baris yang nyaman

garis tabel yang ringan

Jika data banyak, gunakan pagination atau scroll tabel.

Kolom Aksi

Pada setiap baris terdapat kolom Aksi yang berisi dua tombol:

Edit

Hapus

Gunakan ikon kecil agar lebih jelas.

Contoh:

✏️ Edit
🗑️ Hapus

Fungsi Edit Data

Jika pengguna menekan Edit pada salah satu baris data, sistem akan menampilkan form edit anggota.

Form edit memiliki struktur yang sama dengan form tambah anggota, namun seluruh data sudah terisi otomatis.

Tombol pada form edit:

Ubah

Batal

Fungsi Hapus Data

Jika pengguna menekan tombol Hapus, sistem akan menampilkan dialog konfirmasi di tengah layar.

Gunakan komponen dialog yang sama dengan UI yang sudah ada.

Pesan dialog:

Apakah Anda yakin ingin menghapus data?

Tombol dialog:

Batal

Hapus

Jika pengguna memilih Hapus, maka data anggota tersebut akan dihapus dari tabel.

Tombol Tambah Anggota

Di bagian atas halaman terdapat tombol:

Tambah Anggota

Ketika tombol ini ditekan, sistem akan menampilkan form tambah anggota.

Form Tambah Anggota

Form digunakan untuk menambahkan data anggota baru.

Field yang tersedia:

No Anggota

Pengguna mengetik minimal 3 karakter.

Sistem akan melakukan pencarian otomatis dan menampilkan dropdown hasil pencarian.

Contoh hasil dropdown:

016282000003 – Maryetha

Jika dipilih, maka field Nama akan terisi otomatis.

Nama

Field ini terisi otomatis berdasarkan data dari No Anggota yang dipilih.

Pengguna tidak perlu mengisi field ini secara manual.

ID KS

Field ini dapat:

diketik manual

atau dipilih dari dropdown pencarian

Format data:

12 digit angka diikuti nama.

Contoh:

123456789012 – Nama Ketua

ID LO

Field ini menggunakan sistem yang sama seperti ID KS.

Pengguna dapat mengetik atau memilih dari dropdown.

ID AO

Field ini juga menggunakan sistem yang sama.

ID KS Asal

Field ini juga menggunakan dropdown pencarian.

Tanggal MTS

Field ini dapat diisi dengan dua cara:

mengetik tanggal secara manual

memilih melalui ikon kalender

Pemilihan mencakup:

tanggal

bulan

tahun

Tahun Aktif

Field ini juga menggunakan pemilih tanggal atau tahun.

Tanggal JA

Field ini menggunakan date picker yang sama seperti field tanggal lainnya.

Tombol Form

Pada bagian bawah form terdapat tombol:

Simpan

Batal

Tombol Simpan menggunakan warna utama aplikasi.

Fitur Export Data

Pada halaman Data Anggota tersedia fitur export data.

Terdapat dua tombol:

Export PDF

Digunakan untuk mengunduh data anggota dalam bentuk PDF.

Isi PDF berupa tabel data anggota sesuai dengan tabel pada halaman.

Export Excel

Digunakan untuk mengunduh data anggota dalam bentuk file Excel.

Isi Excel berupa tabel data anggota dengan struktur kolom yang sama.

Standarisasi Dialog Konfirmasi

Semua dialog konfirmasi pada halaman Anggota harus menggunakan style dialog yang sama dengan dialog yang sudah ada di UI aplikasi.

Aturan:

dialog muncul di tengah layar

menggunakan overlay transparan

bentuk dialog rounded card

tombol dan ukuran dialog mengikuti komponen yang sudah ada

Hal ini menjaga konsistensi desain di seluruh aplikasi.