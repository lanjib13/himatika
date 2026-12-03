const { z } = require('zod');
const { errorResponse } = require('../utils/response');

const positiveInteger = z
  .number({ error: 'Harus berupa bilangan bulat positif' })
  .int({ error: 'Harus berupa bilangan bulat positif' })
  .positive({ error: 'Harus berupa bilangan bulat positif' })
  .safe({ error: 'Nilai di luar batas yang didukung' });
const coercedPositiveInteger = z
  .coerce.number({ error: 'Harus berupa bilangan bulat positif' })
  .int({ error: 'Harus berupa bilangan bulat positif' })
  .positive({ error: 'Harus berupa bilangan bulat positif' })
  .safe({ error: 'Nilai di luar batas yang didukung' });

function requiredString(field, maxLength) {
  let schema = z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? `${field} wajib diisi`
          : `${field} harus berupa teks`,
    })
    .trim()
    .min(1, { error: `${field} wajib diisi` });

  if (maxLength) {
    schema = schema.max(maxLength, {
      error: `${field} maksimal ${maxLength} karakter`,
    });
  }

  return schema;
}

function optionalString(field, maxLength) {
  let schema = z
    .string({ error: `${field} harus berupa teks` })
    .trim();

  if (maxLength) {
    schema = schema.max(maxLength, {
      error: `${field} maksimal ${maxLength} karakter`,
    });
  }

  return schema.nullable().optional();
}

function requiredInteger(field) {
  return z
    .number({
      error: (issue) =>
        issue.input === undefined
          ? `${field} wajib diisi`
          : `${field} harus berupa bilangan bulat`,
    })
    .int({ error: `${field} harus berupa bilangan bulat` })
    .positive({ error: `${field} harus lebih besar dari 0` })
    .safe({ error: `${field} di luar batas yang didukung` });
}

function nonnegativePrice(field) {
  return z
    .number({ error: `${field} harus berupa angka` })
    .finite({ error: `${field} harus berupa angka valid` })
    .nonnegative({ error: `${field} tidak boleh kurang dari 0` })
    .max(9999999999.99, { error: `${field} di luar batas yang didukung` });
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function dateString(field) {
  return z
    .string({ error: `${field} harus berupa teks` })
    .refine(isValidDate, {
      error: `${field} harus menggunakan format tanggal YYYY-MM-DD yang valid`,
    });
}

function dateTimeString(field) {
  return z
    .string({
      error: (issue) =>
        issue.input === undefined
          ? `${field} wajib diisi`
          : `${field} harus berupa teks`,
    })
    .trim()
    .datetime({ offset: true, error: `${field} harus menggunakan format date-time yang valid` });
}

function bodySchema(fields) {
  return z.object(fields, { error: 'Body harus berupa objek' });
}

const bodySchemas = {
  divisi: bodySchema({
    nama_divisi: requiredString('nama_divisi', 100),
    deskripsi: optionalString('deskripsi'),
    slug: requiredString('slug', 120),
  }),
  anggota: bodySchema({
    id_divisi: requiredInteger('id_divisi'),
    nama: requiredString('nama', 100),
    jabatan: optionalString('jabatan', 100),
    nim: optionalString('nim', 30),
    foto: optionalString('foto'),
    urutan: z
      .number({ error: 'urutan harus berupa bilangan bulat' })
      .int({ error: 'urutan harus berupa bilangan bulat' })
      .safe({ error: 'urutan di luar batas yang didukung' })
      .default(0),
  }),
  proker: bodySchema({
    id_divisi: requiredInteger('id_divisi'),
    nama_proker: requiredString('nama_proker', 150),
    deskripsi: optionalString('deskripsi'),
    tanggal_mulai: dateString('tanggal_mulai').nullable().optional(),
    tanggal_selesai: dateString('tanggal_selesai').nullable().optional(),
    status: z
      .enum(['rencana', 'berjalan', 'selesai'], {
        error: 'status harus salah satu dari: rencana, berjalan, selesai',
      })
      .default('rencana'),
  }),
  galeri: bodySchema({
    judul: requiredString('judul', 150),
    deskripsi: optionalString('deskripsi'),
    gambar: requiredString('gambar'),
    teks_alt: optionalString('teks_alt', 300),
    tanggal_kegiatan: dateString('tanggal_kegiatan').nullable().optional(),
  }),
  hero: bodySchema({
    judul: requiredString('judul', 150),
    deskripsi_singkat: optionalString('deskripsi_singkat', 300),
    gambar: requiredString('gambar'),
    urutan: z
      .number({ error: 'urutan harus berupa bilangan bulat' })
      .int({ error: 'urutan harus berupa bilangan bulat' })
      .safe({ error: 'urutan di luar batas yang didukung' })
      .default(0),
    aktif: z.boolean({ error: 'aktif harus berupa boolean' }).default(true),
  }),
  prestasi: bodySchema({
    nama_prestasi: requiredString('nama_prestasi', 200),
    tingkat: optionalString('tingkat', 50),
    penyelenggara: optionalString('penyelenggara', 150),
    tanggal: dateString('tanggal').nullable().optional(),
    deskripsi: optionalString('deskripsi'),
    foto: optionalString('foto'),
    status: z
      .enum(['draf', 'terbit'], {
        error: 'status harus salah satu dari: draf, terbit',
      })
      .default('terbit'),
  }),
  profil: bodySchema({
    nama_organisasi: requiredString('nama_organisasi', 150),
    deskripsi: optionalString('deskripsi'),
    sejarah: optionalString('sejarah'),
    visi: optionalString('visi'),
    misi: optionalString('misi'),
    logo: optionalString('logo'),
  }),
  struktur: bodySchema({
    id_anggota: requiredInteger('id_anggota'),
    jabatan: requiredString('jabatan', 100),
    urutan: z
      .number({ error: 'urutan harus berupa bilangan bulat' })
      .int({ error: 'urutan harus berupa bilangan bulat' })
      .safe({ error: 'urutan di luar batas yang didukung' })
      .default(0),
    periode: requiredString('periode', 20),
  }),
  berita: bodySchema({
    judul: requiredString('judul', 200),
    slug: requiredString('slug', 220),
    isi: requiredString('isi'),
    gambar_sampul: optionalString('gambar_sampul'),
    tanggal: dateString('tanggal').nullable().optional(),
    status: z
      .enum(['draf', 'terbit'], {
        error: 'status harus salah satu dari: draf, terbit',
      })
      .default('draf'),
  }),
  event: bodySchema({
    judul: requiredString('judul', 200),
    slug: requiredString('slug', 220),
    deskripsi: optionalString('deskripsi'),
    gambar_sampul: optionalString('gambar_sampul'),
    lokasi: optionalString('lokasi', 200),
    waktu_mulai: dateTimeString('waktu_mulai'),
    waktu_selesai: dateTimeString('waktu_selesai').nullable().optional(),
    link_pendaftaran: z
      .string({ error: 'link_pendaftaran harus berupa teks' })
      .trim()
      .max(500, { error: 'link_pendaftaran maksimal 500 karakter' })
      .url({ error: 'link_pendaftaran harus berupa URL yang valid' })
      .nullable()
      .optional(),
    status: z
      .enum(['draf', 'terbit'], {
        error: 'status harus salah satu dari: draf, terbit',
      })
      .default('draf'),
  }).refine(
    (event) =>
      !event.waktu_selesai ||
      Date.parse(event.waktu_selesai) >= Date.parse(event.waktu_mulai),
    {
      path: ['waktu_selesai'],
      error: 'waktu_selesai tidak boleh lebih awal dari waktu_mulai',
    },
  ),
  tokrafKategori: bodySchema({
    nama: requiredString('nama', 100),
    slug: requiredString('slug', 120),
    urutan: z
      .number({ error: 'urutan harus berupa bilangan bulat' })
      .int({ error: 'urutan harus berupa bilangan bulat' })
      .safe({ error: 'urutan di luar batas yang didukung' })
      .default(0),
  }),
  tokrafProduk: bodySchema({
    id_kategori: positiveInteger.nullable().optional(),
    nama: requiredString('nama', 150),
    slug: requiredString('slug', 180),
    deskripsi: optionalString('deskripsi'),
    foto: optionalString('foto'),
    status: z
      .enum(['draf', 'terbit'], {
        error: 'status harus salah satu dari: draf, terbit',
      })
      .default('draf'),
    variants: z
      .array(
        z.object({
          name: requiredString('name varian', 100),
          required: z.boolean().default(true),
          options: z
            .array(
              z.object({
                value: requiredString('value opsi varian', 100),
                label: requiredString('label opsi varian', 100),
                price_adjustment: z
                  .number({ error: 'price_adjustment harus berupa angka' })
                  .finite({ error: 'price_adjustment harus berupa angka valid' })
                  .default(0),
              }),
            )
            .min(1, { error: 'Setiap varian harus memiliki minimal satu opsi' }),
        }),
      )
      .refine(
        (variants) =>
          new Set(variants.map((variant) => variant.name)).size === variants.length,
        { error: 'name varian tidak boleh duplikat' },
      )
      .refine(
        (variants) =>
          variants.every(
            (variant) =>
              new Set(variant.options.map((option) => option.value)).size ===
              variant.options.length,
          ),
        { error: 'value opsi dalam satu varian tidak boleh duplikat' },
      )
      .default([]),
    price_tiers: z
      .array(
        z.object({
          min_quantity: positiveInteger,
          max_quantity: positiveInteger.nullable().optional(),
          unit_price: nonnegativePrice('unit_price'),
        }),
      )
      .refine(
        (tiers) => {
          if (tiers.length === 0) return true;
          const sorted = [...tiers].sort(
            (left, right) => left.min_quantity - right.min_quantity,
          );
          if (sorted[sorted.length - 1].max_quantity !== null) return false;
          for (let index = 0; index < sorted.length - 1; index += 1) {
            const current = sorted[index];
            const next = sorted[index + 1];
            if (current.max_quantity === null || current.max_quantity + 1 !== next.min_quantity) {
              return false;
            }
          }
          return true;
        },
        {
          error:
            'Rentang harga harus berurutan (mulai dari jumlah 1, tanpa celah) dan baris terakhir harus menggunakan max_quantity: null',
        },
      )
      .default([]),
  }),
  tokrafProfilToko: bodySchema({
    nama_toko: requiredString('nama_toko', 150),
    whatsapp_number: z
      .string({ error: 'whatsapp_number harus berupa teks' })
      .trim()
      .regex(/^\+?[1-9]\d{7,14}$/, {
        error: 'whatsapp_number harus menggunakan format internasional, contoh 6281234567890',
      }),
    deskripsi: optionalString('deskripsi'),
    kontak: optionalString('kontak', 500),
  }),
  tokrafEstimasi: bodySchema({
    id_produk: positiveInteger,
    jumlah: positiveInteger,
    varian: z.record(z.string(), z.string()).optional().default({}),
  }),
};

function formatErrors(issues) {
  return issues.reduce((errors, issue) => {
    const field = issue.path.length ? issue.path.join('.') : '_';
    if (!errors[field]) {
      errors[field] = [];
    }
    errors[field].push(issue.message);
    return errors;
  }, {});
}

function validate(schema, source, target) {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return errorResponse(
        res,
        422,
        'Validasi data gagal',
        formatErrors(result.error.issues),
      );
    }

    req[target] = result.data;
    return next();
  };
}

function validateBody(schema) {
  return validate(schema, 'body', 'validatedBody');
}

function validateParams(schema) {
  return validate(schema, 'params', 'validatedParams');
}

function validateQuery(schema) {
  return validate(schema, 'query', 'validatedQuery');
}

module.exports = {
  bodySchemas,
  positiveInteger,
  coercedPositiveInteger,
  requiredString,
  optionalString,
  dateString,
  dateTimeString,
  validateBody,
  validateParams,
  validateQuery,
};
