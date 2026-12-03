require('dotenv').config();

const { createHmac, timingSafeEqual } = require('node:crypto');

const TOKEN_TTL_SECONDS = 8 * 60 * 60;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getSecret() {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('ADMIN_JWT_SECRET wajib diatur dengan minimal 32 karakter');
  }
  return secret;
}

function assertAdminTokenSecret() {
  getSecret();
}

function encodeJson(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function sign(content, secret) {
  return createHmac('sha256', secret).update(content).digest('base64url');
}

function createAdminToken(userId) {
  if (typeof userId !== 'string' || !UUID_PATTERN.test(userId)) {
    throw new Error('ID admin tidak valid');
  }

  const now = Math.floor(Date.now() / 1000);
  const content = `${encodeJson({ alg: 'HS256', typ: 'JWT' })}.${encodeJson({
    sub: userId,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  })}`;

  return `${content}.${sign(content, getSecret())}`;
}

function verifyAdminToken(token) {
  if (typeof token !== 'string') return null;

  const segments = token.split('.');
  if (
    segments.length !== 3 ||
    segments.some((segment) => !/^[A-Za-z0-9_-]+$/.test(segment))
  ) {
    return null;
  }

  const [encodedHeader, encodedPayload, encodedSignature] = segments;
  const content = `${encodedHeader}.${encodedPayload}`;
  const expectedSignature = Buffer.from(sign(content, getSecret()), 'base64url');
  const actualSignature = Buffer.from(encodedSignature, 'base64url');

  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8'));
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    const now = Math.floor(Date.now() / 1000);

    if (
      header.alg !== 'HS256' ||
      header.typ !== 'JWT' ||
      typeof payload.sub !== 'string' ||
      !UUID_PATTERN.test(payload.sub) ||
      typeof payload.iat !== 'number' ||
      typeof payload.exp !== 'number' ||
      payload.exp <= payload.iat ||
      payload.iat > now + 60 ||
      payload.exp <= now ||
      payload.exp - payload.iat > TOKEN_TTL_SECONDS
    ) {
      return null;
    }

    return payload.sub;
  } catch {
    return null;
  }
}

module.exports = {
  createAdminToken,
  verifyAdminToken,
  assertAdminTokenSecret,
  TOKEN_TTL_SECONDS,
};
