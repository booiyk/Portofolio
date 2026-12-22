# Portofolio — Adrian Fikri Fahrezi

Situs portofolio statis (HTML, CSS, JavaScript tanpa build step), di-hosting di Vercel.

## Struktur

| Path | Isi |
| --- | --- |
| `index.html` | Halaman utama: hero, Project Archive, Information, Contact. |
| `content.json` | Data proyek, info, dan kontak. Jika gagal dimuat, `index.html` memakai data cadangan bawaan. |
| `admin.html` | Editor `content.json` dari browser/HP; menyimpan langsung ke repo lewat GitHub API. |
| `works/` | Gambar dan video karya. `works/certificates/` berisi sertifikat. |
| `propfolio/` | Web app jurnal prop firm (data di IndexedDB browser). |
| `portfolio-3d/` | Demo portofolio 3D WebGL. Lihat `portfolio-3d/README.md`. |
| `404.html`, `robots.txt`, `sitemap.xml` | Halaman tidak ditemukan dan berkas untuk mesin pencari. |

## Menjalankan lokal

```sh
python3 -m http.server 5173
```

Lalu buka http://127.0.0.1:5173. Gunakan server HTTP, bukan `file://`, karena `content.json` dimuat dengan `fetch`.

## Menambah karya

1. Unggah file ke `works/` (atau `works/certificates/` untuk sertifikat).
2. Tambahkan entri di `content.json`, atau lewat `admin.html`. Isi `url` dengan path relatif yang diawali `/`, misalnya `/works/nama-file.jpg`, supaya tidak bergantung pada domain.
3. Entri dengan `kind` yang mengandung "Certificate" masuk ke bagian Certificates.

4. Kolom opsional:
   - `case`: studi kasus, berupa daftar `{ "heading": "...", "text": "..." }`, tampil di bawah media.
   - `embed`: isi `false` untuk website yang menolak ditampilkan dalam iframe. `preview` berisi path screenshot penggantinya, misalnya `/works/nama.jpg`.
   - `gallery`: beberapa gambar dalam satu entri, berupa daftar `{ "url": "/works/...", "caption": "..." }`, tampil sebagai grid (dipakai untuk sertifikat FundingPips).

Format yang didukung di detail karya: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`, `.mp4`, `.pdf`, atau tautan website (tampil sebagai iframe).

## Ukuran file

Kompres video sebelum diunggah agar halaman tetap cepat di HP, misalnya:

```sh
ffmpeg -i input.mp4 -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart output.mp4
```

## CV

`cv.pdf` dibuat dari `cv.html`. Setelah mengubah `cv.html`, buat ulang PDF-nya, misalnya dengan membuka `cv.html` di Chrome lalu Print → Save as PDF (ukuran A4, margin default), dan simpan sebagai `cv.pdf`.

## Admin

`admin.html` butuh fine-grained personal access token GitHub yang hanya untuk repo ini, dengan izin **Contents: Read and write**. Beri masa berlaku pada token. Token hanya disimpan di browser perangkat yang dipakai. `admin.html` dikecualikan dari mesin pencari lewat `robots.txt`.

## Domain

`sitemap.xml` dan `robots.txt` memakai `https://portofolio-tawny-three-79.vercel.app`. Kalau domain berganti, perbarui kedua file itu.
