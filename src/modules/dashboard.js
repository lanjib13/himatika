const express = require('express');
const prisma = require('../config/prisma');
const auth = require('../middlewares/auth');
const { requireRoles } = require('../middlewares/authorization');
const { successResponse } = require('../utils/response');

const router = express.Router();
const resources = [
  ['total_anggota', 'anggota'],
  ['total_divisi', 'divisi'],
  ['total_proker', 'proker'],
  ['total_berita', 'berita'],
  ['total_event', 'event'],
  ['total_galeri', 'galeri'],
  ['total_prestasi', 'prestasi'],
];

router.get('/summary', auth, requireRoles(['admin_hima']), async (req, res, next) => {
  try {
    const counts = await Promise.all(
      resources.map(async ([name, table]) => {
        return [name, await prisma[table].count()];
      }),
    );
    const aspirasiBaru = await prisma.aspirasi.count({
      where: { status: 'Baru' },
    });

    return successResponse(res, 'Ringkasan dashboard berhasil ditampilkan', {
      ...Object.fromEntries(counts),
      aspirasi_baru: aspirasiBaru,
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
