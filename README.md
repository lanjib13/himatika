

# HIMATIKA API

REST API untuk website profil, pusat informasi, aspirasi, dan katalog TOKRAF
HIMATIKA. PostgreSQL dikelola melalui Prisma; Supabase tetap digunakan untuk
Auth dan Storage. Dokumentasi interaktif tersedia di
`http://localhost:5000/api-docs`.

## Menjalankan dari awal

1. Salin `.env.example` menjadi `.env`, lalu isi nilai konfigurasi lokal.
2. Jalankan `npm install`.
3. Pastikan `DATABASE_URL` dan `DIRECT_URL` menunjuk ke database Supabase yang
   sama; lihat [.env.example](./.env.example).
4. Database baru: jalankan `npm run db:migrate:deploy`. Database lama: baca
   [catatan baseline dan migrasi](./database-prisma-migration.md) sebelum
   menjalankan perintah migrasi.
5. Jalankan `database/storage.sql` sekali untuk menyiapkan bucket Storage.
6. Buat user di Supabase Authentication, catat UUID-nya, lalu masukkan ke tabel
   `admin` dengan role `admin_hima` atau `admin_ekraf`. Akun awal dari query
   contoh di `database/schema.sql` menggunakan role `admin_hima`.
7. Dari folder proyek, jalankan:

   ```powershell
   npm run dev
   ```

API berjalan pada port `PORT`, atau `5000` jika tidak ditentukan.

Untuk mengubah model database, edit `prisma/schema.prisma` lalu buat migrasi
development dengan `npm run db:migrate:dev`. Pada deployment, jalankan
`npm run db:migrate:deploy`. Jangan gunakan `prisma migrate reset` untuk
database yang menyimpan data.

## Variabel environment

| Variabel | Fungsi |
|---|---|
| `PORT` | Port server (default `5000`). |
| `NODE_ENV` | Lingkungan runtime; gunakan `production` untuk deployment. |
| `SUPABASE_URL` | URL proyek Supabase. |
| `SUPABASE_ANON_KEY` | Anon key untuk proses login Supabase Auth. |
| `SUPABASE_SERVICE_ROLE_KEY` | Akses server ke database dan Supabase Storage; rahasia, jangan pernah dikirim ke browser/client atau dimasukkan ke repository. |
| `DATABASE_URL` | URL PostgreSQL ber-pool untuk koneksi Prisma runtime. |
| `DIRECT_URL` | URL koneksi langsung/session pooler PostgreSQL untuk Prisma Migrate. |
| `CORS_ORIGIN` | Origin frontend yang diizinkan; `*` dapat digunakan saat development. |
| `SUPABASE_STORAGE_BUCKET` | Nama bucket Storage (default `himatika-media`). |
| `MAX_UPLOAD_MB` | Ukuran unggahan maksimal dalam MB (default `5`). |

PRD mengusulkan batas 2 MB per gambar, tetapi menandainya menunggu persetujuan.
Sampai disepakati, konfigurasi proyek tetap 5 MB dan dapat diubah lewat
`MAX_UPLOAD_MB`.

Jangan membagikan atau meng-commit `.env`. Gunakan `.env.example` sebagai
template placeholder, bukan tempat menyimpan kredensial.

## Endpoint

Semua endpoint API menggunakan prefix `/api/v1`.

| Modul | Akses |
|---|---|
| Health | Publik: `GET /health` |
| Authentication | `POST /auth/login`; admin: `POST /auth/logout`, `GET /auth/me` |
| Konten HIMATIKA | Publik: GET daftar/detail; Admin Hima: CRUD konten dan dashboard |
| Aspirasi | Publik: `POST /aspirasi`; Admin Hima: GET, PATCH status, DELETE |
| TOKRAF | Publik: GET produk/kategori/profil toko; Admin Hima dan Admin Ekraf: CRUD produk/kategori, ubah profil toko |
| Upload | Admin: `POST /upload`, `DELETE /upload?path=...` |

Berita, event, dan prestasi publik hanya menampilkan data berstatus `terbit`.
Filter event mendukung `?waktu=mendatang` atau `?waktu=lalu`. Katalog produk
mendukung pagination, `?kategori=<id_kategori>`, dan `?search=<kata>`, serta
hanya menampilkan produk aktif ke pengunjung.

Produk TOKRAF memuat `varian`, daftar `{ "nama": "Ukuran", "opsi": ["S", "M"] }`,
dan `harga_berjenjang`, daftar
`{ "minimum_jumlah": 10, "harga_satuan": 25000 }`. Klien memilih harga dasar
atau gunakan `POST /tokraf/estimate` dengan id produk, jumlah, dan pilihan setiap
varian. Respons memberi ringkasan harga estimasi. Klien membuka WhatsApp
menggunakan nomor dari profil toko; endpoint estimasi tidak membuat pesanan.

## Login dan peran

Login menggunakan email dan kata sandi admin:

```powershell
$body = @{ email = 'admin@himatika.local'; password = '<PASSWORD>' } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post `
    -Uri 'http://localhost:5000/api/v1/auth/login' `
    -ContentType 'application/json' -Body $body
$token = $login.data.access_token
```

Kirim token pada request admin berikutnya:

```powershell
Invoke-RestMethod 'http://localhost:5000/api/v1/auth/me' `
    -Headers @{ Authorization = "Bearer $token" }
```

- `admin_hima` dapat mengelola seluruh konten HIMATIKA dan TOKRAF.
- `admin_ekraf` hanya dapat mengakses dan mengelola TOKRAF.
- Untuk kompatibilitas, API masih menerima `username` sebagai pengganti `email`;
  klien baru harus mengirim email.
- Kata sandi diverifikasi Supabase Auth dan tidak disimpan di tabel aplikasi.
- Akses konten dan tabel aplikasi menggunakan Prisma Client.

Kalkulator harga dan penyusunan pesanan WhatsApp dilakukan oleh klien. API
tidak menyimpan pesanan atau menerima pembayaran; konfirmasi harga final,
pembayaran, COD, dan invoice tetap ditangani admin sesuai PRD.

## Deployment di belakang proxy

Jika API di-deploy di belakang reverse proxy atau platform hosting, atur
`app.set("trust proxy", 1)` agar alamat IP pengunjung terbaca dengan benar oleh
rate limiter. Tanpa konfigurasi ini, pengunjung dapat dianggap berasal dari IP
yang sama. Pengaturan tersebut tidak diaktifkan untuk penggunaan lokal.
#� �h�i�m�a�t�i�k�a�
�
�


