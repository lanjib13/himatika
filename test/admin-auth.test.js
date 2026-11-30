const test = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword } = require('../src/utils/admin-password');
const { createAdminToken, verifyAdminToken } = require('../src/utils/admin-token');

const userId = '9ed89891-3d57-4406-a9af-5474b9e871dc';

test('password hashes verify without storing the raw password', async () => {
  const password = 'a-test-password';
  const passwordHash = await hashPassword(password);

  assert.notEqual(passwordHash, password);
  assert.match(passwordHash, /^scrypt\$16384\$8\$1\$/);
  assert.equal(await verifyPassword(password, passwordHash), true);
  assert.equal(await verifyPassword('wrong-password', passwordHash), false);
});

test('admin tokens verify their signature and reject tampering', () => {
  process.env.ADMIN_JWT_SECRET = 'test-secret-with-at-least-32-characters';
  const token = createAdminToken(userId);

  assert.equal(verifyAdminToken(token), userId);
  const tamperedToken = `${token.slice(0, -1)}${token.endsWith('x') ? 'y' : 'x'}`;
  assert.equal(verifyAdminToken(tamperedToken), null);
  assert.equal(verifyAdminToken('not-a-token'), null);
});
