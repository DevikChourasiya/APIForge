const AppError = require('../utils/AppError');

/**
 * Handles requests to undefined API routes.
 */
function notFound(req, _res, next) {
  next(
    new AppError(
      `Route ${req.method} ${req.originalUrl} not found`,
      404,
      'ROUTE_NOT_FOUND'
    )
  );
}

module.exports = notFound;
