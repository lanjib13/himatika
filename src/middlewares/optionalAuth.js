const auth = require('./auth');

async function optionalAuth(req, res, next) {
  const authorization = req.get('authorization');
  if (!authorization) {
    req.user = null;
    return next();
  }

  try {
    const result = await auth.authenticateRequest(req);
    req.user = result.invalidToken ? null : result.user;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = optionalAuth;
