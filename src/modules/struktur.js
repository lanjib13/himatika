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

const router = express.Router();
const paramsSchema = z.object({ id: coercedPositiveInteger });
const querySchema = z.object({
  periode: z.string().trim().min(1, {
    error: 'periode tidak boleh kosong',
  }).optional(),
});
const memberSelection = {
  anggota: { select: { nama: true, foto: true } },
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
      const { id_anggota, jabatan, urutan, periode } = req.validatedBody;
      const data = await prisma.strukturOrganisasi.create({
        data: { id_anggota: BigInt(id_anggota), jabatan, urutan, periode },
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
      const { id_anggota, jabatan, urutan, periode } = req.validatedBody;
      const data = await prisma.strukturOrganisasi.update({
        where: { id_struktur: BigInt(req.validatedParams.id) },
        data: { id_anggota: BigInt(id_anggota), jabatan, urutan, periode },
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
