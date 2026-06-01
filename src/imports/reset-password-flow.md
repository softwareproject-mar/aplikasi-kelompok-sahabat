Buat alur Atur Ulang Kata Sandi yang dimulai dari halaman Lupa Kata Sandi (sesuai UI terlampir).

1) Halaman Lupa Kata Sandi

Pada halaman ini pengguna mengisi Email lalu menekan tombol Kirim OTP.

Aksi: Klik “Kirim OTP”

Saat tombol Kirim OTP ditekan, sistem mengirim kode OTP 6 digit angka ke email pengguna.

Contoh format OTP: 123456 (6 digit).

Kondisi Validasi Email

Jika email kosong / format tidak valid → tampilkan pesan singkat di bawah field email:

Email tidak valid.

Jika email tidak terdaftar → tampilkan pesan:

Email tidak terdaftar.

Jika email valid dan terdaftar → lanjut ke popup OTP.

2) Popup Verifikasi OTP (Atur Ulang Kata Sandi)

Setelah OTP berhasil dikirim, tampilkan popup di atas halaman.

Konten Popup

Judul: Verifikasi OTP
Pesan: Masukkan OTP yang dikirim ke email Anda.
Tampilkan email pengguna (misal: nama@email.com).

Input OTP

Input berupa 6 kotak angka (6 digit).

Hanya menerima angka.

Auto focus ke kotak pertama, auto pindah saat angka diisi.

Tombol Popup

Batal → menutup popup dan kembali ke halaman Lupa Kata Sandi.

Verifikasi → memeriksa OTP.

“Kirim ulang OTP”

Ada teks/aksi: Kirim ulang OTP

Bisa digunakan setelah timer selesai.

3) Ketentuan OTP

Berlaku sama seperti flow daftar akun.

1.⁠ ⁠Masa berlaku OTP

OTP berlaku 5 menit.

Jika kadaluarsa tampilkan pesan:

OTP kadaluarsa. Silahkan kirim ulang.

2.⁠ ⁠Timer Kirim Ulang OTP

Kirim ulang OTP bisa dilakukan setelah 60 detik.

Saat belum bisa, tampilkan:

Kirim ulang OTP dalam 60 detik

3.⁠ ⁠Batas percobaan OTP

Maksimal 3 kali percobaan.

Jika melebihi batas:

Terlalu banyak percobaan. Coba lagi nanti.

4) Kondisi OTP Salah / Gagal
OTP Salah

Jika OTP yang dimasukkan tidak sesuai:

Tampilkan pesan di bawah input OTP:

OTP salah. Silahkan coba lagi.

OTP Gagal (kendala sistem)

Jika verifikasi gagal karena jaringan/server:

Tampilkan pesan:

Verifikasi gagal. Coba lagi.

5) Jika OTP Berhasil → Halaman Buat Kata Sandi Baru

Jika OTP benar, popup ditutup dan pengguna diarahkan ke halaman Buat Kata Sandi Baru.

Header

Ikon back di kiri.

Judul: Buat Kata Sandi Baru

Form
1.⁠ ⁠Kata Sandi Baru

Placeholder: Masukkan kata sandi baru
Ada ikon mata (show/hide).

2.⁠ ⁠Konfirmasi Kata Sandi Baru

Placeholder: Ulangi kata sandi baru
Ada ikon mata (show/hide).

Aturan Kata Sandi (opsional tampilkan seperti daftar akun)

Minimal 8 karakter

Huruf besar

Huruf kecil

Angka

Simbol

Tombol

Tombol utama: Simpan

Kondisi tombol:

Tidak aktif (abu-abu) jika field belum lengkap / tidak sesuai.

Aktif jika semua valid.

Pesan error singkat

Jika konfirmasi tidak sama:

Kata sandi tidak sama.

Jika tidak memenuhi aturan:

Kata sandi belum sesuai.
6) Splash Screen Berhasil (Kata Sandi Diperbaharui)

Setelah pengguna berhasil membuat kata sandi baru, tampilkan halaman atau popup sukses sebelum diarahkan kembali ke halaman Masuk.

Ikon

Di bagian atas tampilkan ikon sukses berupa:

Ikon centang di dalam lingkaran (check icon)

Ikon ini menandakan bahwa proses pembaruan kata sandi berhasil.

Gunakan warna yang konsisten dengan tema aplikasi, misalnya:

lingkaran kuning / emas

ikon centang berwarna biru tua atau putih

Judul

Kata Sandi Berhasil Diperbaharui

Pesan

Kata sandi Anda berhasil diperbaharui.
Silahkan masuk menggunakan kata sandi baru.

Tombol

Masuk

Ketika tombol Masuk ditekan, pengguna akan diarahkan ke halaman Masuk.

Catatan UX

Gunakan layout centered vertical seperti halaman sebelumnya.

Ikon sukses berada di atas judul agar mudah terlihat.

Tambahkan sedikit animasi ringan (opsional) seperti scale-in atau fade-in untuk meningkatkan pengalaman pengguna.