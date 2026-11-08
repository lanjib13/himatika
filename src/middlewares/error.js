const { errorResponse } = require('../utils/response');

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message;
  let errors = err.errors || null;

  if (err.code === 'P2002' || err.code === '23505') {
    statusCode = 422;
    message = 'Data duplikat';
  } else if (err.code === 'P2003' || err.code === '23503') {
    statusCode = 422;
    message = 'Referensi data tidak valid';
  } else if (err.code === 'P2025') {
    statusCode = 404;
    message = 'Data tidak ditemukan';
    errors = null;
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    message = 'Ukuran file melebihi batas';
  } else if (statusCode === 400) {
    message = 'Request tidak valid';
  } else if (statusCode === 404) {
    message = 'Data tidak ditemukan';
    errors = null;
  } else if (statusCode >= 500) {
    statusCode = 500;
    message = 'Terjadi kesalahan pada server';
    errors = null;
    console.error('Terjadi kesalahan pada server');
  } else {
    message = 'Request tidak dapat diproses';
  }

  return errorResponse(res, statusCode, message, errors);
}

module.exports = errorHandler;