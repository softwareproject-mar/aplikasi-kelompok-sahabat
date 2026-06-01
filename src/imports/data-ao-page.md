usun ulang dengan logika yang benar-benar sama seperti halaman Anggota. Jadi semua fungsi, layout, tombol, dialog, popup, export, search, dan aksi tabel mengikuti persis halaman Anggota. Yang berbeda hanya judul halaman, nama kolom tabel, dan isi form. 
Halaman Data AO

Ketika pengguna menekan ikon Data AO pada halaman Beranda, sistem akan membuka halaman Data AO.

Halaman ini memiliki layout, struktur, dan fungsi yang sama persis dengan halaman Anggota, meliputi:

header dan back navigation

area tombol aksi

kolom pencarian

tabel data

aksi per baris (Edit & Hapus)

popup form tambah/edit

dialog konfirmasi

export PDF dan Excel

Perbedaannya hanya pada:

judul halaman

nama kolom tabel

field pada form

ID AO yang dibuat otomatis oleh sistem

Header Halaman

Header mengikuti style yang sama seperti halaman Anggota.

Elemen header:

ikon Back di kiri

judul halaman Data AO

Tinggi header, warna background, serta jarak padding harus sama persis dengan halaman Anggota.

Area Tombol Aksi

Di bawah header terdapat area tombol aksi yang sama seperti halaman Anggota.

Tombol yang tersedia:

Tambah (ikon +)

Export PDF (ikon PDF)

Export Excel (ikon Excel)

Tombol berada di atas search bar, bukan di dalam header.

Ukuran tombol compact dan tidak terlalu lebar.

Kolom Pencarian

Di bawah tombol aksi terdapat kolom pencarian.

Placeholder:

Cari ID AO, nomor anggota, atau nama

Fungsi pencarian sama seperti pada halaman Anggota.

Tabel Data AO

Data ditampilkan dalam bentuk tabel seperti pada halaman Anggota.

Kolom tabel:

No

ID AO

No Anggota

Nama

Status

Tanggal Status

Aksi

Desain tabel mengikuti style yang sama dengan tabel pada halaman Anggota.

Kolom Aksi

Pada setiap baris data terdapat kolom Aksi yang berisi:

Edit

Hapus

Ikon dan ukuran tombol harus sama seperti pada halaman Anggota.

Fungsi Edit Data

Jika pengguna menekan Edit, maka akan muncul popup form Edit Data AO.

Form edit menggunakan form yang sama dengan form Tambah Data AO, tetapi data sudah terisi otomatis.

Tombol pada form edit:

Ubah

Batal

Fungsi Hapus Data

Jika pengguna menekan tombol Hapus, tampilkan dialog konfirmasi dengan style yang sama seperti dialog yang sudah ada pada UI.

Pesan dialog:

Apakah Anda yakin ingin menghapus data?

Tombol:

Batal

Hapus

Jika pengguna memilih Hapus, maka data akan dihapus dari tabel.

Popup Form Tambah Data AO

Ketika pengguna menekan tombol Tambah, sistem akan menampilkan popup form Tambah Data AO.

Layout popup harus sama seperti popup Tambah Anggota:

muncul di tengah layar

tidak keluar dari layout mobile

body form dapat discroll

tombol bawah sticky

Field Form
No Anggota

Field ini menerima input angka.

Saat pengguna mengetik, sistem akan menampilkan dropdown pilihan nomor anggota yang sesuai dengan input.

Pengguna dapat memilih salah satu data dari dropdown tersebut.

Nama

Field ini terisi otomatis berdasarkan No Anggota yang dipilih.

Pengguna tidak perlu mengisi field ini secara manual.

Status

Field ini merupakan input teks biasa.

Pengguna dapat mengisi status sesuai kebutuhan.

Tanggal Status

Field ini digunakan untuk memasukkan tanggal.

Pengguna dapat:

mengetik tanggal secara manual

atau memilih melalui ikon kalender (date picker)

Generate Otomatis ID AO

Pada form Tambah Data AO, tidak terdapat field input ID AO.

ID AO akan dibuat otomatis oleh sistem saat data disimpan.

ID AO yang dihasilkan memiliki format 12 digit.

Ketentuan Format ID AO

Format ID terdiri dari:

6 digit kode obormas + 1 digit kode role + 5 digit running number

1. Kode Obormas (6 Digit)

Contoh:

016005

2. Digit ke-7: Kode Role

Kode role berdasarkan jenis data.

Untuk Data AO, kode role adalah:

5

Sehingga menjadi:

0160055

3. Running Number (5 Digit)

5 digit terakhir adalah nomor urut otomatis dengan leading zero.

Range:

00001 sampai 99999

Contoh ID AO

Jika:

Kode Obormas = 016005
Kode Role AO = 5
Running number = 00001

Maka ID AO yang dihasilkan:

016005500001

ID tersebut kemudian akan otomatis muncul pada kolom ID AO di tabel Data AO.

Tombol Form

Pada bagian bawah popup terdapat tombol:

Batal

Simpan

Tombol Simpan hanya aktif jika data yang diperlukan sudah diisi dengan benar.

Export Data

Halaman Data AO juga memiliki fitur export yang sama dengan halaman Anggota.

Export PDF

Mengunduh data dalam bentuk PDF berisi tabel Data AO.

Export Excel

Mengunduh data dalam bentuk Excel berisi tabel Data AO.

Konsistensi Desain

Halaman Data AO harus mengikuti seluruh aturan desain yang sama dengan halaman Anggota, termasuk:

style header

style tabel

ukuran ikon

dialog konfirmasi

popup form

layout tombol aksi

export data

Hal ini memastikan pengalaman pengguna tetap konsisten di seluruh aplikasi.