require('dotenv').config();

const express = require('express');
const prisma = require('../config/prisma');
const auth = require('../middlewares/auth');
const { loginRateLimit } = require('../middlewares/rateLimit');
const { successResponse, errorResponse } = require('../utils/response');
const { verifyPassword } = require('../utils/admin-password');
const { createAdminToken } = require('../utils/admin-token');

const router = express.Router();
const INVALID_CREDENTIALS_MESSAGE = 'Username/email atau kata sandi salah';

function logLoginFailure(reason) {
  if (process.env.NODE_ENV !== 'production') {
    console.error(`Login gagal: ${reason}`);
  }
}

async function login(req, res, next) {
  try {
    const { email, username, password } = req.body || {};
    const identity = typeof email === 'string' ? email : username;

    if (
      typeof identity !== 'string' ||
      typeof password !== 'string' ||
      !identity.trim() ||
      !password
    ) {
      return errorResponse(res, 400, 'Request tidak valid');
    }

    const normalizedIdentity = identity.trim().toLowerCase();
    const admin = typeof email === 'string'
      ? await prisma.admin.findFirst({
          where: { email: { equals: normalizedIdentity, mode: 'insensitive' } },
          select: {
            user_id: true,
            username: true,
            nama: true,
            email: true,
            role: true,
            password_hash: true,
          },
        })
      : await prisma.admin.findUnique({
          where: { username: normalizedIdentity },
          select: {
            user_id: true,
            username: true,
            nama: true,
            email: true,
            role: true,
            password_hash: true,
          },
        });

    if (!admin) {
      logLoginFailure('admin tidak ditemukan');
      return errorResponse(res, 401, INVALID_CREDENTIALS_MESSAGE);
    }

    if (!admin.password_hash) {
      logLoginFailure('password admin belum disetel');
      return errorResponse(res, 401, INVALID_CREDENTIALS_MESSAGE);
    }

    if (!(await verifyPassword(password, admin.password_hash))) {
      logLoginFailure('kata sandi admin tidak valid');
      return errorResponse(res, 401, INVALID_CREDENTIALS_MESSAGE);
    }

    return successResponse(res, 'Login berhasil', {
      access_token: createAdminToken(admin.user_id),
      token_type: 'Bearer',
      admin: {
        user_id: admin.user_id,
        username: admin.username,
        nama: admin.nama,
        role: admin.role,
      },
    });
  } catch (error) {
    return next(error);
  }
}

function logout(req, res) {
  return successResponse(res, 'Logout berhasil');
}

function getCurrentAdmin(req, res) {
  return successResponse(res, 'Informasi admin berhasil ditampilkan', req.user);
}

router.post('/login', loginRateLimit, login);
router.post('/logout', auth, logout);
router.get('/me', auth, getCurrentAdmin);

module.exports = router;