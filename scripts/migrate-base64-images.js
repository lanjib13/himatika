/**
 * Migrasi: gambar base64 (data:image/...) di DB -> Supabase Storage.
 *
 * Untuk setiap rekaman yang menyimpan gambar sebagai base64, skrip ini:
 *   1. membaca & mengurut base64,
 *   2. mengunggah ke Supabase Storage pada folder sesuai jenis data,
 *   3. mengganti nilai di DB (gambar/foto/logo) dengan URL publik storage.
 *
 * Cara pakai: npm run db:migrate:images (atau: node scripts/migrate-base64-images.js)
 */
require('dotenv').config();
const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const supabase = require('../src/config/supabase');

const prisma = new PrismaClient();
const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'himatika-media';
const extensions = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
};

// [nama, akses model, kolom id, kolom gambar, folder storage]
const SOURCES = [
  ['galeri', () => prisma.galeri, 'id_galeri', 'gambar', 'galeri'],
  ['anggota', () => prisma.anggota, 'id_anggota', 'foto', 'anggota'],
  ['profil', () => prisma.profil, 'id_profil', 'logo', 'profil'],
];

function parseDataUrl(value) {
  const match = value.match(/^data:(image\/[a-z+.-]+);base64,(.*)$/s);
  if (!match) return null;
  return { mime: match[1], buffer: Buffer.from(match[2], 'base64') };
}

async function uploadToStorage(buffer, mime, folder) {
  const ext = extensions[mime];
  if (!ext) throw new Error(`Tipe gambar tidak didukung: ${mime}`);
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const storage = supabase.storage.from(bucket);
  const { error } = await storage.upload(path, buffer, {
    contentType: mime,
    upsert: false,
  });
  if (error) throw error;
  const { data } = storage.getPublicUrl(path);
  return data.publicUrl;
}

async function main() {
  let migrated = 0;
  let failed = 0;

  for (const [name, accessor, idColumn, imageColumn, folder] of SOURCES) {
    const model = accessor();
    const rows = await model.findMany({
      select: { [idColumn]: true, [imageColumn]: true },
    });

    for (const row of rows) {
      const value = row[imageColumn];
      if (typeof value !== 'string' || !value.startsWith('data:image')) continue;

      const id = row[idColumn];
      const parsed = parseDataUrl(value);
      if (!parsed) {
        console.warn(`[${name}] #${id}: data URL tidak valid, dilewati.`);
        failed += 1;
        continue;
      }

      try {
        const url = await uploadToStorage(parsed.buffer, parsed.mime, folder);
        await model.update({
          where: { [idColumn]: id },
          data: { [imageColumn]: url },
        });
        console.log(
          `[${name}] #${id}: ${parsed.mime} ${Math.round(
            parsed.buffer.length / 1024,
          )}KB -> ${url}`,
        );
        migrated += 1;
      } catch (error) {
        failed += 1;
        console.error(`[${name}] #${id} gagal:`, error.message);
      }
    }
  }

  console.log(
    `\nSelesai. Bermigrasi: ${migrated}, gagal: ${failed}.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
