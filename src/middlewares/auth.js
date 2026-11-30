const prisma = require('../config/prisma');
const { errorResponse } = require('../utils/response');
const { verifyAdminToken } = require('../utils/admin-token');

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

  const userId = verifyAdminToken(token);
  if (!userId) {
    return { user: null, invalidToken: true };
  }

  const admin = await prisma.admin.findUnique({
    where: { user_id: userId },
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