Buat halaman Daftar Akun yang muncul ketika pengguna menekan tombol “Daftar” pada halaman Masuk.

Header

Di bagian atas halaman terdapat ikon panah kembali (back) di sisi kiri yang berfungsi untuk kembali ke halaman Masuk.

Di tengah header terdapat judul halaman:

Daftar Akun

Halaman ini berfokus pada form pendaftaran akun baru.

Form Pendaftaran

Di tengah halaman terdapat card / container dengan sudut rounded yang berisi beberapa field input untuk membuat akun baru.

1. Nama

Label: Nama

Input field dengan placeholder:

Masukkan nama

Field ini digunakan untuk memasukkan nama lengkap pengguna.

2. Email

Label: Email

Input field dengan placeholder:

Masukkan email

Field ini digunakan untuk memasukkan alamat email yang akan digunakan untuk akun.

3. Kata Sandi

Label: Kata Sandi

Input field dengan placeholder:

Masukkan kata sandi

Pada field ini terdapat ikon mata (eye icon) di sisi kanan untuk menampilkan atau menyembunyikan kata sandi.

Di bawah field ini terdapat indikator aturan kata sandi yang harus dipenuhi pengguna:

Minimal 8 karakter

Mengandung huruf besar (A–Z)

Mengandung huruf kecil (a–z)

Mengandung angka (0–9)

Mengandung simbol (@ # $ % !)

Indikator ini membantu pengguna membuat kata sandi yang aman.

4. Konfirmasi Kata Sandi

Label: Konfirmasi Kata Sandi

Input field dengan placeholder:

Ulangi kata sandi

Field ini digunakan untuk memastikan bahwa kata sandi yang dimasukkan sama dengan kata sandi sebelumnya.

Field ini juga memiliki ikon mata untuk menampilkan atau menyembunyikan isi kata sandi.

Tombol Aksi

Di bagian bawah form terdapat tombol utama:

Daftar

Tombol ini memiliki dua kondisi:

Tidak Aktif (Disabled)
Jika masih ada field yang belum diisi atau aturan kata sandi belum terpenuhi, tombol berwarna abu-abu dan tidak dapat ditekan.

Aktif (Enabled)
Jika semua field telah diisi dengan benar dan aturan kata sandi terpenuhi, tombol berubah menjadi warna utama aplikasi dan dapat ditekan.

Navigasi Tambahan

Di bagian bawah halaman terdapat teks:

Sudah punya akun? Masuk

Kata Masuk merupakan link yang mengarahkan pengguna kembali ke halaman Masuk.

Verifikasi OTP

Jika semua data telah diisi dengan benar dan pengguna menekan tombol Daftar, maka akan muncul popup verifikasi OTP.

Popup ini digunakan untuk memverifikasi email pengguna sebelum akun berhasil dibuat.

Judul Popup

Verifikasi OTP

Deskripsi

Tampilkan teks:

Masukkan kode OTP yang telah dikirim ke:

Di bawahnya tampilkan alamat email pengguna yang digunakan saat pendaftaran.

Contoh:

marhasitungkir3@gmail.com

Input OTP

Terdapat kotak input kode OTP dengan 6 digit angka.

Format input terdiri dari 6 kotak angka.

Contoh tampilan:

0 0 0 0 0 0

Pengguna harus memasukkan 6 digit kode OTP yang diterima melalui email.

Ketentuan OTP

Untuk meningkatkan keamanan dan pengalaman pengguna, terdapat beberapa ketentuan dalam proses verifikasi OTP.

1. Batas Waktu OTP

Kode OTP memiliki masa berlaku selama 5 menit.

Jika waktu telah habis, OTP dianggap kadaluarsa dan pengguna harus meminta kode baru.

Pesan yang ditampilkan:

Kode OTP telah kadaluarsa. Silakan kirim ulang OTP.

2. Timer Kirim Ulang OTP

Setelah OTP dikirim, tombol Kirim ulang OTP tidak dapat langsung digunakan.

Akan muncul timer hitung mundur selama 60 detik sebelum pengguna dapat mengirim ulang OTP.

Contoh tampilan:

Kirim ulang OTP dalam 60 detik

Setelah waktu habis, teks berubah menjadi:

Kirim ulang OTP

3. Batas Percobaan OTP

Pengguna memiliki maksimal 3 kali percobaan untuk memasukkan kode OTP yang benar.

Jika pengguna salah memasukkan OTP sebanyak 3 kali, maka proses verifikasi akan dibatasi sementara.

Pesan yang ditampilkan:

Anda telah melebihi batas percobaan OTP. Silakan coba kembali beberapa saat lagi.

Pengguna dapat mencoba kembali setelah beberapa waktu atau meminta OTP baru.

Kondisi Jika OTP Salah

Jika pengguna memasukkan kode OTP yang salah, maka akan muncul pesan kesalahan di bawah input OTP.

Contoh pesan:

Kode OTP yang Anda masukkan tidak valid. Silakan coba lagi.

Input OTP tetap aktif sehingga pengguna dapat mencoba kembali.

Kondisi Jika OTP Berhasil

Jika pengguna berhasil memasukkan kode OTP yang benar, maka akan muncul halaman atau popup pemberitahuan.

Halaman ini berisi informasi bahwa akun sedang menunggu aktivasi.

Judul

Pendaftaran Berhasil

Pesan

Akun Anda berhasil didaftarkan.
Silakan tunggu hingga akun Anda diaktifkan.
Informasi aktivasi akan dikirimkan melalui email yang telah Anda daftarkan.

Tombol

Oke

Ketika tombol Oke ditekan, pengguna akan dialihkan ke halaman Masuk.

Catatan Desain

Gunakan layout centered vertical agar fokus pengguna tetap pada form pendaftaran dan proses verifikasi.

Background menggunakan warna utama aplikasi (kuning / emas) agar konsisten dengan tampilan halaman lainnya.

Container form dan popup menggunakan sudut rounded untuk memberikan tampilan yang modern, bersih, dan mudah digunakan.