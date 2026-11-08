-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "admin" (
    "user_id" UUID NOT NULL,
    "username" VARCHAR(50) NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "role" VARCHAR(20) NOT NULL DEFAULT 'admin_hima',

    CONSTRAINT "admin_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "profil" (
    "id_profil" BIGSERIAL NOT NULL,
    "nama_organisasi" VARCHAR(150) NOT NULL,
    "deskripsi" TEXT,
    "sejarah" TEXT,
    "visi" TEXT,
    "misi" TEXT,
    "logo" TEXT,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profil_pkey" PRIMARY KEY ("id_profil")
);

-- CreateTable
CREATE TABLE "divisi" (
    "id_divisi" BIGSERIAL NOT NULL,
    "nama_divisi" VARCHAR(100) NOT NULL,
    "deskripsi" TEXT,
    "slug" VARCHAR(120) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "divisi_pkey" PRIMARY KEY ("id_divisi")
);

-- CreateTable
CREATE TABLE "anggota" (
    "id_anggota" BIGSERIAL NOT NULL,
    "id_divisi" BIGINT,
    "nama" VARCHAR(100) NOT NULL,
    "jabatan" VARCHAR(100),
    "nim" VARCHAR(30),
    "foto" TEXT,
    "urutan" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "anggota_pkey" PRIMARY KEY ("id_anggota")
);

-- CreateTable
CREATE TABLE "proker" (
    "id_proker" BIGSERIAL NOT NULL,
    "id_divisi" BIGINT NOT NULL,
    "nama_proker" VARCHAR(150) NOT NULL,
    "deskripsi" TEXT,
    "tanggal_mulai" DATE,
    "tanggal_selesai" DATE,
    "status" VARCHAR(20) NOT NULL DEFAULT 'rencana',

    CONSTRAINT "proker_pkey" PRIMARY KEY ("id_proker")
);

-- CreateTable
CREATE TABLE "berita" (
    "id_berita" BIGSERIAL NOT NULL,
    "judul" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "isi" TEXT NOT NULL,
    "gambar_sampul" TEXT,
    "tanggal" DATE,
    "status" VARCHAR(10) NOT NULL DEFAULT 'draf',
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "berita_pkey" PRIMARY KEY ("id_berita")
);

-- CreateTable
CREATE TABLE "event" (
    "id_event" BIGSERIAL NOT NULL,
    "judul" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "deskripsi" TEXT,
    "gambar_sampul" TEXT,
    "lokasi" VARCHAR(200),
    "waktu_mulai" TIMESTAMPTZ(6) NOT NULL,
    "waktu_selesai" TIMESTAMPTZ(6),
    "link_pendaftaran" VARCHAR(500),
    "status" VARCHAR(10) NOT NULL DEFAULT 'draf',
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_pkey" PRIMARY KEY ("id_event")
);

-- CreateTable
CREATE TABLE "galeri" (
    "id_galeri" BIGSERIAL NOT NULL,
    "judul" VARCHAR(150) NOT NULL,
    "deskripsi" TEXT,
    "gambar" TEXT NOT NULL,
    "teks_alt" VARCHAR(300),
    "tanggal_kegiatan" DATE,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "galeri_pkey" PRIMARY KEY ("id_galeri")
);

-- CreateTable
CREATE TABLE "prestasi" (
    "id_prestasi" BIGSERIAL NOT NULL,
    "nama_prestasi" VARCHAR(200) NOT NULL,
    "tingkat" VARCHAR(50),
    "penyelenggara" VARCHAR(150),
    "tanggal" DATE,
    "deskripsi" TEXT,
    "foto" TEXT,
    "status" VARCHAR(10) NOT NULL DEFAULT 'terbit',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prestasi_pkey" PRIMARY KEY ("id_prestasi")
);

-- CreateTable
CREATE TABLE "struktur_organisasi" (
    "id_struktur" BIGSERIAL NOT NULL,
    "id_anggota" BIGINT NOT NULL,
    "jabatan" VARCHAR(100) NOT NULL,
    "urutan" INTEGER NOT NULL DEFAULT 0,
    "periode" VARCHAR(20) NOT NULL,

    CONSTRAINT "struktur_organisasi_pkey" PRIMARY KEY ("id_struktur")
);

-- CreateTable
CREATE TABLE "aspirasi" (
    "id_aspirasi" BIGSERIAL NOT NULL,
    "nama" VARCHAR(100),
    "kontak" VARCHAR(100),
    "kategori" VARCHAR(50) NOT NULL,
    "pesan" TEXT NOT NULL,
    "status" VARCHAR(10) NOT NULL DEFAULT 'Baru',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "aspirasi_pkey" PRIMARY KEY ("id_aspirasi")
);

-- CreateTable
CREATE TABLE "tokraf_kategori" (
    "id_kategori" BIGSERIAL NOT NULL,
    "nama_kategori" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "urutan" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tokraf_kategori_pkey" PRIMARY KEY ("id_kategori")
);

-- CreateTable
CREATE TABLE "tokraf_produk" (
    "id_produk" BIGSERIAL NOT NULL,
    "id_kategori" BIGINT,
    "nama_produk" VARCHAR(150) NOT NULL,
    "slug" VARCHAR(180) NOT NULL,
    "deskripsi" TEXT,
    "foto" TEXT,
    "harga_dasar" DECIMAL(12,2) NOT NULL,
    "varian" JSONB NOT NULL DEFAULT '[]',
    "harga_berjenjang" JSONB NOT NULL DEFAULT '[]',
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tokraf_produk_pkey" PRIMARY KEY ("id_produk")
);

-- CreateTable
CREATE TABLE "tokraf_profil_toko" (
    "id" SMALLINT NOT NULL DEFAULT 1,
    "nama_toko" VARCHAR(150) NOT NULL,
    "nomor_whatsapp" VARCHAR(16) NOT NULL,
    "deskripsi" TEXT,
    "kontak" VARCHAR(500),
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tokraf_profil_toko_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_username_key" ON "admin"("username");

-- CreateIndex
CREATE UNIQUE INDEX "divisi_slug_key" ON "divisi"("slug");

-- CreateIndex
CREATE INDEX "idx_anggota_divisi" ON "anggota"("id_divisi");

-- CreateIndex
CREATE INDEX "idx_anggota_urutan" ON "anggota"("urutan", "id_anggota");

-- CreateIndex
CREATE INDEX "idx_proker_divisi" ON "proker"("id_divisi");

-- CreateIndex
CREATE UNIQUE INDEX "berita_slug_key" ON "berita"("slug");

-- CreateIndex
CREATE INDEX "idx_berita_status" ON "berita"("status");

-- CreateIndex
CREATE UNIQUE INDEX "event_slug_key" ON "event"("slug");

-- CreateIndex
CREATE INDEX "idx_event_status_waktu" ON "event"("status", "waktu_mulai");

-- CreateIndex
CREATE INDEX "idx_struktur_periode" ON "struktur_organisasi"("periode", "urutan");

-- CreateIndex
CREATE INDEX "idx_aspirasi_status" ON "aspirasi"("status");

-- CreateIndex
CREATE UNIQUE INDEX "tokraf_kategori_slug_key" ON "tokraf_kategori"("slug");

-- CreateIndex
CREATE INDEX "idx_tokraf_kategori_urutan" ON "tokraf_kategori"("urutan");

-- CreateIndex
CREATE UNIQUE INDEX "tokraf_produk_slug_key" ON "tokraf_produk"("slug");

-- CreateIndex
CREATE INDEX "idx_tokraf_produk_kategori" ON "tokraf_produk"("id_kategori");

-- CreateIndex
CREATE INDEX "idx_tokraf_produk_aktif" ON "tokraf_produk"("aktif");

-- AddForeignKey
ALTER TABLE "anggota" ADD CONSTRAINT "anggota_id_divisi_fkey" FOREIGN KEY ("id_divisi") REFERENCES "divisi"("id_divisi") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proker" ADD CONSTRAINT "proker_id_divisi_fkey" FOREIGN KEY ("id_divisi") REFERENCES "divisi"("id_divisi") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "struktur_organisasi" ADD CONSTRAINT "struktur_organisasi_id_anggota_fkey" FOREIGN KEY ("id_anggota") REFERENCES "anggota"("id_anggota") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tokraf_produk" ADD CONSTRAINT "tokraf_produk_id_kategori_fkey" FOREIGN KEY ("id_kategori") REFERENCES "tokraf_kategori"("id_kategori") ON DELETE SET NULL ON UPDATE CASCADE;

-- Constraints and policies not represented by Prisma's schema language.
CREATE UNIQUE INDEX "idx_admin_email" ON "admin"(lower("email"));

ALTER TABLE "admin"
  ADD CONSTRAINT "admin_role_check" CHECK ("role" IN ('admin_hima', 'admin_ekraf')),
  ADD CONSTRAINT "admin_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES auth.users("id") ON DELETE CASCADE;
ALTER TABLE "berita"
  ADD CONSTRAINT "berita_status_check" CHECK ("status" IN ('draf', 'terbit')),
  ADD CONSTRAINT "berita_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES auth.users("id") ON DELETE SET NULL;
ALTER TABLE "event"
  ADD CONSTRAINT "event_status_check" CHECK ("status" IN ('draf', 'terbit')),
  ADD CONSTRAINT "event_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES auth.users("id") ON DELETE SET NULL,
  ADD CONSTRAINT "event_waktu_selesai_check" CHECK ("waktu_selesai" IS NULL OR "waktu_selesai" >= "waktu_mulai");
ALTER TABLE "galeri"
  ADD CONSTRAINT "galeri_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES auth.users("id") ON DELETE SET NULL;
ALTER TABLE "proker"
  ADD CONSTRAINT "proker_status_check" CHECK ("status" IN ('rencana', 'berjalan', 'selesai'));
ALTER TABLE "aspirasi"
  ADD CONSTRAINT "aspirasi_pesan_check" CHECK (char_length("pesan") >= 5),
  ADD CONSTRAINT "aspirasi_status_check" CHECK ("status" IN ('Baru', 'Dibaca', 'Diproses', 'Selesai'));
ALTER TABLE "prestasi"
  ADD CONSTRAINT "prestasi_status_check" CHECK ("status" IN ('draf', 'terbit'));
ALTER TABLE "tokraf_produk"
  ADD CONSTRAINT "tokraf_produk_harga_dasar_check" CHECK ("harga_dasar" >= 0),
  ADD CONSTRAINT "tokraf_produk_varian_check" CHECK (jsonb_typeof("varian") = 'array'),
  ADD CONSTRAINT "tokraf_produk_harga_berjenjang_check" CHECK (jsonb_typeof("harga_berjenjang") = 'array');
ALTER TABLE "tokraf_profil_toko"
  ADD CONSTRAINT "tokraf_profil_toko_id_check" CHECK ("id" = 1);

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profil_updated BEFORE UPDATE ON "profil"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_aspirasi_updated BEFORE UPDATE ON "aspirasi"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_tokraf_produk_updated BEFORE UPDATE ON "tokraf_produk"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_tokraf_profil_updated BEFORE UPDATE ON "tokraf_profil_toko"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE "admin" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "profil" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "divisi" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "anggota" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "proker" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "berita" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "event" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "galeri" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "prestasi" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "struktur_organisasi" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "aspirasi" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tokraf_kategori" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tokraf_produk" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tokraf_profil_toko" ENABLE ROW LEVEL SECURITY;
