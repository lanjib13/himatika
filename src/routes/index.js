const express = require('express');
const authRoutes = require('../modules/auth');
const divisiRoutes = require('../modules/divisi');
const anggotaRoutes = require('../modules/anggota');
const prokerRoutes = require('../modules/proker');
const galeriRoutes = require('../modules/galeri');
const heroRoutes = require('../modules/hero');
const prestasiRoutes = require('../modules/prestasi');
const beritaRoutes = require('../modules/berita');
const eventRoutes = require('../modules/event');
const profilRoutes = require('../modules/profil');
const strukturRoutes = require('../modules/struktur');
const dashboardRoutes = require('../modules/dashboard');
const uploadRoutes = require('../modules/upload');
const aspirasiRoutes = require('../modules/aspirasi');
const tokrafRoutes = require('../modules/tokraf');
const { successResponse } = require('../utils/response');

const router = express.Router();

router.get('/health', (req, res) =>
  successResponse(res, 'API HIMATIKA berjalan', { status: 'ok' }),
);
router.use('/auth', authRoutes);
router.use('/divisi', divisiRoutes);
router.use('/anggota', anggotaRoutes);
router.use('/proker', prokerRoutes);
router.use('/galeri', galeriRoutes);
router.use('/hero', heroRoutes);
router.use('/prestasi', prestasiRoutes);
router.use('/berita', beritaRoutes);
router.use('/event', eventRoutes);
router.use('/profil', profilRoutes);
router.use('/struktur-organisasi', strukturRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/upload', uploadRoutes);
router.use('/aspirasi', aspirasiRoutes);
router.use('/tokraf', tokrafRoutes);

module.exports = router;