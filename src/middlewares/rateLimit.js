const rateLimit = require('express-rate-limit');
const { errorResponse } = require('../utils/response');

function createRateLimiter(windowMs, limit) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler(req, res) {
      return errorResponse(res, 429, 'Terlalu banyak request');
    },
  });
}

const globalRateLimit = createRateLimiter(60 * 1000, 100);
const loginRateLimit = createRateLimiter(15 * 60 * 1000, 10);
const uploadRateLimit = createRateLimiter(15 * 60 * 1000, 30);
const aspirasiRateLimit = createRateLimiter(15 * 60 * 1000, 5);

module.exports = {
  globalRateLimit,
  loginRateLimit,
  uploadRateLimit,
  aspirasiRateLimit,
};
