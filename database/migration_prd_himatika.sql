-- Migrasi dari skema HIMATIKA API sebelumnya ke kebutuhan PRD v1.1.
-- Aman dijalankan berulang kali pada database yang telah memiliki skema lama.

begin;

alter table admin add column if not exists role varchar(20) not null
  default 'admin_hima'
  check (role in ('admin_hima', 'admin_ekraf'));
create unique index if not exists idx_admin_email on admin (lower(email));

alter table anggota add column if not exists jabatan varchar(100);
alter table anggota add column if not exists urutan int not null default 0;
alter table galeri add column if not exists teks_alt varchar(300);
alter table prestasi add column if not exists status varchar(10) not null
  default 'terbit' check (status in ('draf', 'terbit'));

create table if not exists tokraf_kategori (
  id_kategori   bigint generated always as identity primary key,
  nama_kategori varchar(100) not null,
  slug          varchar(120) not null unique,
  urutan        int not null default 0,
  created_at    timestamptz not null default now()
);

create table if not exists tokraf_produk (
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

create table if not exists tokraf_profil_toko (
  id             smallint primary key default 1 check (id = 1),
  nama_toko      varchar(150) not null,
  nomor_whatsapp varchar(16) not null,
  deskripsi      text,
  kontak         varchar(500),
  updated_at     timestamptz not null default now()
);

create index if not exists idx_anggota_urutan
  on anggota(urutan, id_anggota);
create index if not exists idx_tokraf_produk_kategori
  on tokraf_produk(id_kategori);
create index if not exists idx_tokraf_produk_aktif
  on tokraf_produk(aktif);
create index if not exists idx_tokraf_kategori_urutan
  on tokraf_kategori(urutan);

create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_tokraf_produk_updated on tokraf_produk;
create trigger trg_tokraf_produk_updated before update on tokraf_produk
  for each row execute function set_updated_at();
drop trigger if exists trg_tokraf_profil_updated on tokraf_profil_toko;
create trigger trg_tokraf_profil_updated before update on tokraf_profil_toko
  for each row execute function set_updated_at();

alter table tokraf_kategori enable row level security;
alter table tokraf_produk enable row level security;
alter table tokraf_profil_toko enable row level security;

commit;
