const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const auth = require('../middlewares/auth');
const { requireRoles } = require('../middlewares/authorization');
const {
  bodySchemas,
  coercedPositiveInteger,
  validateBody,
  validateParams,
  validateQuery,
} = require('../middlewares/validate');
const {
  successResponse,
} = require('../utils/response');

// Urutan tampil ditentukan otomatis dari hierarki jabatan (bukan input manual).
function rankJabatan(jabatan) {
  const j = (jabatan || '').trim().toLowerCase();
  if (j === 'ketua') return 1;
  if (j === 'wakil ketua') return 2;
  if (j === 'sekretaris i') return 3;
  if (j === 'sekretaris ii') return 4;
  if (j === 'bendahara i') return 5;
  if (j === 'bendahara ii') return 6;
  if (j === 'bendahara iii') return 7;
  if (j.includes('pembimbing')) return 8;
  if (j.includes('koordinator')) return 9;
  return 10;
}

const router = express.Router();
const paramsSchema = z.object({ id: coercedPositiveInteger });
const querySchema = z.object({
  periode: z.string().trim().min(1, {
    error: 'periode tidak boleh kosong',
  }).optional(),
});
const memberSelection = {
  anggota: { select: { nama: true, nim: true, foto: true } },
};

router.get('/', validateQuery(querySchema), async (req, res, next) => {
  try {
    const data = await prisma.strukturOrganisasi.findMany({
      where: req.validatedQuery.periode
        ? { periode: req.validatedQuery.periode }
        : undefined,
      include: memberSelection,
      orderBy: { urutan: 'asc' },
    });

    return successResponse(
      res,
      'Struktur organisasi berhasil ditampilkan',
      data,
    );
  } catch (error) {
    return next(error);
  }
});

router.post(
  '/',
  auth,
  requireRoles(['admin_hima']),
  validateBody(bodySchemas.struktur),
  async (req, res, next) => {
    try {
      const { id_anggota, jabatan, periode } = req.validatedBody;
      const data = await prisma.strukturOrganisasi.create({
        data: {
          id_anggota: BigInt(id_anggota),
          jabatan,
          periode,
          urutan: rankJabatan(jabatan),
        },
        include: memberSelection,
      });

      return successResponse(
        res,
        'Struktur organisasi berhasil ditambahkan',
        data,
        201,
      );
    } catch (error) {
      return next(error);
    }
  },
);

router.put(
  '/:id',
  auth,
  requireRoles(['admin_hima']),
  validateParams(paramsSchema),
  validateBody(bodySchemas.struktur),
  async (req, res, next) => {
    try {
      const { id_anggota, jabatan, periode } = req.validatedBody;
      const data = await prisma.strukturOrganisasi.update({
        where: { id_struktur: BigInt(req.validatedParams.id) },
        data: {
          id_anggota: BigInt(id_anggota),
          jabatan,
          periode,
          urutan: rankJabatan(jabatan),
        },
        include: memberSelection,
      });

      return successResponse(
        res,
        'Struktur organisasi berhasil diperbarui',
        data,
      );
    } catch (error) {
      return next(error);
    }
  },
);

router.delete(
  '/:id',
  auth,
  requireRoles(['admin_hima']),
  validateParams(paramsSchema),
  async (req, res, next) => {
    try {
      await prisma.strukturOrganisasi.delete({
        where: { id_struktur: BigInt(req.validatedParams.id) },
      });

      return res.status(200).json({
        success: true,
        message: 'Struktur organisasi berhasil dihapus',
      });
    } catch (error) {
      return next(error);
    }
  },
);

module.exports = router;
