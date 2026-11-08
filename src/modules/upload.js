const crypto = require('crypto');
const express = require('express');
const supabase = require('../config/supabase');
const auth = require('../middlewares/auth');
const { requireRoles } = require('../middlewares/authorization');
const { ALLOWED_FOLDERS, uploadImage } = require('../middlewares/upload');
const { uploadRateLimit } = require('../middlewares/rateLimit');
const { errorResponse, successResponse } = require('../utils/response');

const router = express.Router();
const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'himatika-media';
const extensions = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

router.use(uploadRateLimit);

router.post(
  '/',
  auth,
  requireRoles(['admin_hima', 'admin_ekraf']),
  uploadImage,
  async (req, res, next) => {
    try {
      const extension = extensions[req.file.mimetype];
      const path = `${req.body.folder}/${crypto.randomUUID()}.${extension}`;
      const storage = supabase.storage.from(bucket);
      const { error } = await storage.upload(path, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

      if (error) {
        return next(error);
      }

      const { data } = storage.getPublicUrl(path);
      return successResponse(
        res,
        'File berhasil diunggah',
        {
          path,
          url: data.publicUrl,
          size: req.file.size,
          mime_type: req.file.mimetype,
        },
        201,
      );
    } catch (error) {
      return next(error);
    }
  },
);

router.delete(
  '/',
  auth,
  requireRoles(['admin_hima', 'admin_ekraf']),
  async (req, res, next) => {
    try {
      const { path } = req.query;
      const hasAllowedFolder =
        typeof path === 'string' &&
        [...ALLOWED_FOLDERS].some((folder) => path.startsWith(`${folder}/`));

      if (
        !hasAllowedFolder ||
        path.includes('..') ||
        path.endsWith('/') ||
        path.includes('\\')
      ) {
        return errorResponse(res, 422, 'Validasi data gagal', {
          path: ['Path file tidak valid'],
        });
      }
      if (req.user.role === 'admin_ekraf' && !path.startsWith('tokraf/')) {
        return errorResponse(res, 403, 'Anda tidak memiliki akses ke fitur ini');
      }

      const { error } = await supabase.storage.from(bucket).remove([path]);
      if (error) {
        return next(error);
      }

      return res.status(200).json({
        success: true,
        message: 'File berhasil dihapus',
      });
    } catch (error) {
      return next(error);
    }
  },
);

module.exports = router;
