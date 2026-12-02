# Portfolio 3D

Template portofolio responsif berbahasa Indonesia, tanpa dependency eksternal.

## Jalankan

Dari folder ini, jalankan `npm run dev`, lalu buka http://127.0.0.1:5173.
Diperlukan Python 3 untuk server lokal dan Node.js untuk pemeriksaan. Tidak perlu `npm install`.
Gunakan server HTTP karena JavaScript memakai ES modules; jangan membuka index.html melalui file://.

## Verifikasi

- `npm test`: validasi geometri, normal, indeks, sambungan permukaan, dan batas resolusi.
- `npm run check`: periksa sintaks JavaScript.
- Tidak ada proses build; HTML, CSS, dan JavaScript dapat langsung dihosting sebagai situs statis.

## Konten yang perlu diganti

- `[Nama Anda]`, `studio.anda`, serta paragraf profil pada index.html.
- Dua proyek konsep berlabel demo; detailnya terdapat pada objek `projects` di app.js.
- Alamat contoh `email-anda@example.com` di index.html dan app.js.
- Keahlian dan metadata halaman sesuai profil asli.

## Interaksi

- Seret objek 3D dengan mouse atau sentuhan; gulir vertikal di ponsel tetap tersedia.
- Saat kanvas fokus: tombol panah memutar, +/- memperbesar/memperkecil, 0 mengatur ulang.
- Gulir mouse saat kanvas fokus untuk zoom.
- Tiga pilihan warna, jeda/lanjutkan putaran, dan tombol reset.
- Detail karya memakai dialog native; Escape menutup dan fokus kembali ke pemicu.
- Salin kontak menampilkan status; jika clipboard diblokir, alamat dipilih untuk disalin manual.
- Preferensi reduced motion mematikan putaran otomatis secara default.
- WebGL tidak tersedia: tampilkan objek alternatif CSS dan pertahankan konten portofolio.

## Aset dan teknologi

Seluruh geometri WebGL, shader, ilustrasi CSS, ikon SVG, dan favicon dibuat lokal untuk template ini. Tidak ada gambar, font, library, analitik, atau aset pihak ketiga yang diunduh. Font menggunakan font sistem. Render dijeda saat objek di luar layar atau tab tidak aktif; rasio piksel dibatasi 2.
