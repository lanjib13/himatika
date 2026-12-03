CREATE TABLE "hero_slide" (
    "id_hero_slide" BIGSERIAL NOT NULL,
    "judul" VARCHAR(150) NOT NULL,
    "deskripsi_singkat" VARCHAR(300),
    "gambar" TEXT NOT NULL,
    "urutan" INTEGER NOT NULL DEFAULT 0,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hero_slide_pkey" PRIMARY KEY ("id_hero_slide")
);

CREATE INDEX "idx_hero_slide_urutan" ON "hero_slide"("urutan");
