require('dotenv').config();

const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const prisma = require('../config/prisma');
const auth = require('../middlewares/auth');
const { loginRateLimit } = require('../middlewares/rateLimit');
const { successResponse, errorResponse } = require('../utils/response');

const router = express.Router();
const INVALID_CREDENTIALS_MESSAGE = 'Email atau kata sandi salah';
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('SUPABASE_URL dan SUPABASE_ANON_KEY wajib diatur');
}

const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

function logLoginFailure(reason) {
  if (process.env.NODE_ENV !== 'production') {
    console.error(`Login gagal: ${reason}`);
    console.error(
      `SUPABASE_URL terbaca: ${Boolean(supabaseUrl)}, SUPABASE_ANON_KEY terbaca: ${Boolean(supabaseAnonKey)}`,
    );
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
          select: { user_id: true, username: true, nama: true, email: true, role: true },
        })
      : await prisma.admin.findUnique({
          where: { username: normalizedIdentity },
          select: { user_id: true, username: true, nama: true, email: true, role: true },
        });

    if (!admin) {
      logLoginFailure('admin tidak ditemukan');
      return errorResponse(res, 401, INVALID_CREDENTIALS_MESSAGE);
    }

    const { data, error } = await supabaseAuth.auth.signInWithPassword({
      email: admin.email,
      password,
    });

    if (error) {
      logLoginFailure('autentikasi Supabase gagal');
      return errorResponse(res, 401, INVALID_CREDENTIALS_MESSAGE);
    }

    if (!data.session || !data.session.access_token) {
      logLoginFailure('sesi autentikasi tidak tersedia');
      return errorResponse(res, 401, INVALID_CREDENTIALS_MESSAGE);
    }

    return successResponse(res, 'Login berhasil', {
      access_token: data.session.access_token,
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