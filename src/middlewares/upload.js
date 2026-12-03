const multer = require('multer');
const { errorResponse } = require('../utils/response');

const ALLOWED_FOLDERS = new Set([
  'profil',
  'anggota',
  'berita',
  'event',
  'galeri',
  'hero',
  'prestasi',
  'tokraf',
]);
const MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const fileSizeLimit = Number(process.env.MAX_UPLOAD_MB) > 0
  ? Number(process.env.MAX_UPLOAD_MB) * 1024 * 1024
  : 5 * 1024 * 1024;

const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: fileSizeLimit },
  fileFilter(req, file, callback) {
    if (!MIME_TYPES.has(file.mimetype)) {
      const error = new Error('Tipe file tidak diizinkan');
      error.statusCode = 422;
      error.errors = { file: ['Tipe file harus JPEG, PNG, atau WebP'] };
      return callback(error);
    }
    return callback(null, true);
  },
});

function uploadImage(req, res, next) {
  parser.single('file')(req, res, (error) => {
    if (error) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return next(error);
      }
      if (!error.statusCode) {
        error.statusCode = 422;
        error.message = 'Request upload tidak valid';
        error.errors = { file: ['File tidak valid'] };
      }
      return next(error);
    }

    if (!ALLOWED_FOLDERS.has(req.body.folder)) {
      return errorResponse(res, 422, 'Validasi data gagal', {
        folder: ['Folder tidak diizinkan'],
      });
    }
    if (req.user.role === 'admin_ekraf' && req.body.folder !== 'tokraf') {
      return errorResponse(res, 403, 'Anda tidak memiliki akses ke fitur ini');
    }
    if (!req.file) {
      return errorResponse(res, 422, 'Validasi data gagal', {
        file: ['File wajib diunggah'],
      });
    }

    return next();
  });
}

module.exports = {
  ALLOWED_FOLDERS,
  uploadImage,
};
