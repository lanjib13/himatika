const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const auth = require('../middlewares/auth');
const { requireRoles } = require('../middlewares/authorization');
const { aspirasiRateLimit } = require('../middlewares/rateLimit');
const {
  coercedPositiveInteger,
  validateBody,
  validateParams,
  validateQuery,
} = require('../middlewares/validate');
const {
  errorResponse,
  paginatedResponse,
  successResponse,
} = require('../utils/response');

const router = express.Router();
const statuses = ['Baru', 'Dibaca', 'Diproses', 'Selesai'];
const optionalContact = (field) =>
  z
    .string({ error: `${field} harus berupa teks` })
    .trim()
    .max(100, { error: `${field} maksimal 100 karakter` })
    .transform((value) => value || null)
    .nullable()
    .optional();
const submitSchema = z.object(
  {
    nama: optionalContact('nama'),
    kontak: optionalContact('kontak'),
    kategori: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? 'kategori wajib diisi'
            : 'kategori harus berupa teks',
      })
      .trim()
      .min(1, { error: 'kategori wajib diisi' })
      .max(50, { error: 'kategori maksimal 50 karakter' }),
    pesan: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? 'pesan wajib diisi'
            : 'pesan harus berupa teks',
      })
      .trim()
      .min(5, { error: 'pesan minimal 5 karakter' }),
  },
  { error: 'Body harus berupa objek' },
);
const statusSchema = z.object(
  {
    status: z.enum(statuses, {
      error: 'status harus salah satu dari: Baru, Dibaca, Diproses, Selesai',
    }),
  },
  { error: 'Body harus berupa objek' },
);
const querySchema = z.object({
  page: z.coerce.number().int().safe().min(1, {
    error: 'page harus berupa bilangan bulat minimal 1',
  }).default(1),
  limit: z.coerce.number().int().safe().min(1, {
    error: 'limit harus berupa bilangan bulat minimal 1',
  }).max(100, {
    error: 'limit maksimal 100',
  }).default(10),
  status: z.enum(statuses, {
    error: 'status harus salah satu dari: Baru, Dibaca, Diproses, Selesai',
  }).optional(),
});
const paramsSchema = z.object({ id: coercedPositiveInteger });

function validate(schema, source, target) {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const errors = {};
      for (const issue of result.error.issues) {
        const field = issue.path.length ? issue.path.join('.') : '_';
        errors[field] ||= [];
        errors[field].push(issue.message);
      }
      return errorResponse(res, 422, 'Validasi data gagal', errors);
    }

    req[target] = result.data;
    return next();
  };
}

function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

router.post(
  '/',
  aspirasiRateLimit,
  validate(submitSchema, 'body', 'validatedBody'),
  asyncRoute(async (req, res, next) => {
    const { nama, kontak, kategori, pesan } = req.validatedBody;
    const data = await prisma.aspirasi.create({
      data: {
        nama: nama ?? null,
        kontak: kontak ?? null,
        kategori,
        pesan,
        status: 'Baru',
      },
      select: { id_aspirasi: true, status: true },
    });

    return successResponse(res, 'Aspirasi berhasil dikirim', data, 201);
  }),
);

router.get(
  '/',
  auth,
  requireRoles(['admin_hima']),
  validate(querySchema, 'query', 'validatedQuery'),
  asyncRoute(async (req, res, next) => {
    const { page, limit, status } = req.validatedQuery;
    const from = (page - 1) * limit;
    if (!Number.isSafeInteger(from)) {
      return errorResponse(res, 422, 'Validasi data gagal', {
        page: ['Nomor halaman di luar batas yang didukung'],
      });
    }

    const where = status ? { status } : undefined;
    const [data, count] = await Promise.all([
      prisma.aspirasi.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: from,
        take: limit,
      }),
      prisma.aspirasi.count({ where }),
    ]);

    return paginatedResponse(
      res,
      'Daftar aspirasi berhasil ditampilkan',
      data,
      {
        page,
        limit,
        total_data: count,
        total_pages: Math.ceil(count / limit),
      },
    );
  }),
);

router.get(
  '/:id',
  auth,
  requireRoles(['admin_hima']),
  validate(paramsSchema, 'params', 'validatedParams'),
  asyncRoute(async (req, res, next) => {
    const data = await prisma.aspirasi.findUnique({
      where: { id_aspirasi: BigInt(req.validatedParams.id) },
    });
    if (!data) {
      return errorResponse(res, 404, 'Aspirasi tidak ditemukan');
    }

    return successResponse(res, 'Detail aspirasi berhasil ditampilkan', data);
  }),
);

router.patch(
  '/:id/status',
  auth,
  requireRoles(['admin_hima']),
  validate(paramsSchema, 'params', 'validatedParams'),
  validate(statusSchema, 'body', 'validatedBody'),
  asyncRoute(async (req, res, next) => {
    const data = await prisma.aspirasi.update({
      where: { id_aspirasi: BigInt(req.validatedParams.id) },
      data: {
        status: req.validatedBody.status,
        updated_at: new Date(),
      },
    });

    return successResponse(res, 'Status aspirasi berhasil diperbarui', data);
  }),
);

router.delete(
  '/:id',
  auth,
  requireRoles(['admin_hima']),
  validate(paramsSchema, 'params', 'validatedParams'),
  asyncRoute(async (req, res, next) => {
    await prisma.aspirasi.delete({
      where: { id_aspirasi: BigInt(req.validatedParams.id) },
    });

    return res.status(200).json({
      success: true,
      message: 'Aspirasi berhasil dihapus',
    });
  }),
);

module.exports = router;
