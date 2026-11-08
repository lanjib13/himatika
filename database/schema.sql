-- =========================================================
-- Skema historis HIMATIKA API (Supabase / PostgreSQL).
-- Migrasi baru dikelola melalui prisma/schema.prisma dan prisma/migrations.
-- Untuk database lama, lihat docs/database-prisma-migration.md sebelum migrasi.
-- =========================================================

-- ---------- Tabel ----------

create table admin (
  user_id  uuid primary key references auth.users(id) on delete cascade,
  username varchar(50)  not null unique,   -- simpan huruf kecil
  nama     varchar(100) not null,
  email    varchar(150) not null,          -- internal, jangan dikirim ke client
  role     varchar(20) not null default 'admin_hima'
           check (role in ('admin_hima', 'admin_ekraf'))
);

-- Migrasi aman untuk instalasi yang sudah memiliki tabel admin.
alter table admin add column if not exists role varchar(20) not null
  default 'admin_hima'
  check (role in ('admin_hima', 'admin_ekraf'));
create unique index if not exists idx_admin_email on admin (lower(email));

create table profil (
  id_profil       bigint generated always as identity primary key,
  nama_organisasi varchar(150) not null,
  deskripsi       text,
  sejarah         text,
  visi            text,
  misi            text,
  logo            text,
  updated_at      timestamptz not null default now()
);

create table divisi (
  id_divisi   bigint generated always as identity primary key,
  nama_divisi varchar(100) not null,
  deskripsi   text,
  slug        varchar(120) not null unique,
  created_at  timestamptz not null default now()
);

create table anggota (
  id_anggota bigint generated always as identity primary key,
  id_divisi  bigint references divisi(id_divisi) on delete set null,
  nama       varchar(100) not null,
  jabatan    varchar(100),
  nim        varchar(30),
  foto       text,
  urutan     int not null default 0,
  created_at timestamptz not null default now()
);

alter table anggota add column if not exists jabatan varchar(100);
alter table anggota add column if not exists urutan int not null default 0;

create table proker (
  id_proker       bigint generated always as identity primary key,
  id_divisi       bigint not null references divisi(id_divisi) on delete cascade,
  nama_proker     varchar(150) not null,
  deskripsi       text,
  tanggal_mulai   date,
  tanggal_selesai date,
  status          varchar(20) not null default 'rencana'
                  check (status in ('rencana','berjalan','selesai'))
);

create table berita (
  id_berita     bigint generated always as identity primary key,
  judul         varchar(200) not null,
  slug          varchar(220) not null unique,
  isi           text not null,
  gambar_sampul text,
  tanggal       date,
  status        varchar(10) not null default 'draf'
                check (status in ('draf','terbit')),
  created_by    uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now()
);

create table event (
  id_event         bigint generated always as identity primary key,
  judul            varchar(200) not null,
  slug             varchar(220) not null unique,
  deskripsi        text,
  gambar_sampul    text,
  lokasi           varchar(200),
  waktu_mulai      timestamptz not null,
  waktu_selesai    timestamptz,
  link_pendaftaran varchar(500),
  status           varchar(10) not null default 'draf'
                   check (status in ('draf','terbit')),
  created_by       uuid references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  check (waktu_selesai is null or waktu_selesai >= waktu_mulai)
);

create table galeri (
  id_galeri        bigint generated always as identity primary key,
  judul            varchar(150) not null,
  deskripsi        text,
  gambar           text not null,
  teks_alt         varchar(300),
  tanggal_kegiatan date,
  created_by       uuid references auth.users(id) on delete set null,
  created_at       timestamptz not null default now()
);

alter table galeri add column if not exists teks_alt varchar(300);

create table prestasi (
  id_prestasi   bigint generated always as identity primary key,
  nama_prestasi varchar(200) not null,
  tingkat       varchar(50),
  penyelenggara varchar(150),
  tanggal       date,
  deskripsi     text,
  foto          text,
  status        varchar(10) not null default 'terbit'
                check (status in ('draf','terbit')),
  created_at    timestamptz not null default now()
);

alter table prestasi add column if not exists status varchar(10) not null
  default 'terbit' check (status in ('draf','terbit'));

create table struktur_organisasi (
  id_struktur bigint generated always as identity primary key,
  id_anggota  bigint not null references anggota(id_anggota) on delete cascade,
  jabatan     varchar(100) not null,
  urutan      int not null default 0,
  periode     varchar(20) not null
);

create table aspirasi (
  id_aspirasi bigint generated always as identity primary key,
  nama        varchar(100),
  kontak      varchar(100),
  kategori    varchar(50) not null,
  pesan       text not null check (char_length(pesan) >= 5),
  status      varchar(10) not null default 'Baru'
              check (status in ('Baru','Dibaca','Diproses','Selesai')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table tokraf_kategori (
  id_kategori   bigint generated always as identity primary key,
  nama_kategori varchar(100) not null,
  slug          varchar(120) not null unique,
  urutan        int not null default 0,
  created_at    timestamptz not null default now()
);

create table tokraf_produk (
  id_produk        bigint generated always as identity primary key,
  id_kategori      bigint references tokraf_kategori(id_kategori) on delete set null,
  nama_produk      varchar(150) not null,
  slug             varchar(180) not null unique,
  deskripsi        text,
  foto             text,
  harga_dasar      numeric(12,2) not null check (harga_dasar >= 0),
  varian           jsonb not null default '[]'::jsonb
                   check (jsonb_typeof(varian) = 'array'),
  harga_berjenjang jsonb not null default '[]'::jsonb
                   check (jsonb_typeof(harga_berjenjang) = 'array'),
  aktif            boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table tokraf_profil_toko (
  id              smallint primary key default 1 check (id = 1),
  nama_toko       varchar(150) not null,
  nomor_whatsapp  varchar(16) not null,
  deskripsi       text,
  kontak          varchar(500),
  updated_at      timestamptz not null default now()
);

-- ---------- Index ----------

create index idx_anggota_divisi   on anggota(id_divisi);
create index idx_anggota_urutan   on anggota(urutan, id_anggota);
create index idx_proker_divisi    on proker(id_divisi);
create index idx_berita_status    on berita(status);
create index idx_event_status_waktu on event(status, waktu_mulai);
create index idx_struktur_periode on struktur_organisasi(periode, urutan);
create index idx_aspirasi_status  on aspirasi(status);
create index idx_tokraf_produk_kategori on tokraf_produk(id_kategori);
create index idx_tokraf_produk_aktif on tokraf_produk(aktif);
create index idx_tokraf_kategori_urutan on tokraf_kategori(urutan);

-- ---------- Trigger updated_at ----------

create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_profil_updated   before update on profil
  for each row execute function set_updated_at();
create trigger trg_aspirasi_updated before update on aspirasi
  for each row execute function set_updated_at();
create trigger trg_tokraf_produk_updated before update on tokraf_produk
  for each row execute function set_updated_at();
create trigger trg_tokraf_profil_updated before update on tokraf_profil_toko
  for each row execute function set_updated_at();

-- ---------- Keamanan: RLS aktif tanpa policy ----------
-- Akses langsung dengan anon key ditolak.
-- Backend memakai service_role key (melewati RLS).

alter table admin               enable row level security;
alter table profil              enable row level security;
alter table divisi              enable row level security;
alter table anggota             enable row level security;
alter table proker              enable row level security;
alter table berita              enable row level security;
alter table event               enable row level security;
alter table galeri              enable row level security;
alter table prestasi            enable row level security;
alter table struktur_organisasi enable row level security;
alter table aspirasi            enable row level security;
alter table tokraf_kategori     enable row level security;
alter table tokraf_produk       enable row level security;
alter table tokraf_profil_toko  enable row level security;

-- =========================================================
-- MEMBUAT AKUN ADMIN (manual, sekali saja)
-- 1. Supabase → Authentication → Users → Add user
--    - Email : bebas, mis. admin@himatika.local (tidak perlu email asli)
--    - Password : kuat
--    - Centang "Auto Confirm User"
-- 2. Salin UUID user tersebut, lalu jalankan:
--
-- insert into admin (user_id, username, nama, email, role)
-- values ('UUID-USER-DI-SINI', 'admin', 'Admin HIMATIKA', 'admin@himatika.local', 'admin_hima');
-- Untuk Admin Ekraf, tambahkan kolom role dan gunakan nilai 'admin_ekraf'.
-- =========================================================
