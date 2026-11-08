const { errorResponse } = require('../utils/response');
const optionalAuth = require('./optionalAuth');

function requireRoles(roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return errorResponse(res, 403, 'Anda tidak memiliki akses ke fitur ini');
    }

    return next();
  };
}

function optionalRoles(roles) {
  return (req, res, next) =>
    optionalAuth(req, res, (error) => {
      if (error) {
        return next(error);
      }
      if (req.user && !roles.includes(req.user.role)) {
        return errorResponse(res, 403, 'Anda tidak memiliki akses ke fitur ini');
      }

      return next();
    });
}

module.exports = { requireRoles, optionalRoles };
