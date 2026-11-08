const express = require('express');
const prisma = require('../config/prisma');
const auth = require('../middlewares/auth');
const { requireRoles } = require('../middlewares/authorization');
const { bodySchemas, validateBody } = require('../middlewares/validate');
const { errorResponse, successResponse } = require('../utils/response');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const data = await prisma.profil.findFirst({
      orderBy: { id_profil: 'asc' },
    });
    if (!data) {
      return errorResponse(res, 404, 'Profil tidak ditemukan');
    }

    return successResponse(res, 'Profil berhasil ditampilkan', data);
  } catch (error) {
    return next(error);
  }
});

router.put(
  '/',
  auth,
  requireRoles(['admin_hima']),
  validateBody(bodySchemas.profil),
  async (req, res, next) => {
    try {
      const {
        nama_organisasi,
        deskripsi,
        sejarah,
        visi,
        misi,
        logo,
      } = req.validatedBody;
      const values = {
        nama_organisasi,
        deskripsi,
        sejarah,
        visi,
        misi,
        logo,
        updated_at: new Date(),
      };
      const existing = await prisma.profil.findFirst({
        orderBy: { id_profil: 'asc' },
        select: { id_profil: true },
      });

      const result = existing
        ? await prisma.profil.update({
            where: { id_profil: existing.id_profil },
            data: values,
          })
        : await prisma.profil.create({ data: values });

      return successResponse(res, 'Profil berhasil diperbarui', result);
    } catch (error) {
      return next(error);
    }
  },
);

module.exports = router;
