const supabase = require('../config/supabase');
const prisma = require('../config/prisma');
const { errorResponse } = require('../utils/response');

const UNAUTHORIZED_MESSAGE = 'Belum login atau token tidak valid';

function getBearerToken(req) {
  const authorization = req.get('authorization');
  const match = authorization && authorization.match(/^Bearer\s+(.+)$/i);

  return match ? match[1].trim() : null;
}

async function authenticateRequest(req) {
  const token = getBearerToken(req);

  if (!token) {
    return { user: null, invalidToken: true };
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error) {
    if (error.status >= 400 && error.status < 500) {
      return { user: null, invalidToken: true };
    }

    throw error;
  }

  if (!data.user) {
    return { user: null, invalidToken: true };
  }

  const admin = await prisma.admin.findUnique({
    where: { user_id: data.user.id },
    select: { user_id: true, username: true, nama: true, role: true },
  });

  if (!admin) {
    return { user: null, invalidToken: true };
  }

  return {
    user: {
      user_id: admin.user_id,
      username: admin.username,
      nama: admin.nama,
      role: admin.role,
    },
    invalidToken: false,
  };
}

async function auth(req, res, next) {
  try {
    const result = await authenticateRequest(req);

    if (result.invalidToken) {
      return errorResponse(res, 401, UNAUTHORIZED_MESSAGE);
    }

    req.user = result.user;
    return next();
  } catch (error) {
    return next(error);
  }
}

auth.authenticateRequest = authenticateRequest;
auth.UNAUTHORIZED_MESSAGE = UNAUTHORIZED_MESSAGE;

module.exports = auth;