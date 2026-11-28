const env = require('../config/env');

/**
 * Normalizes Mongoose, Express JSON parser, and operational AppError exceptions
 * into a consistent JSON error envelope.
 */
function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected internal server error occurred';
  let details = err.details || null;

  // 1. Malformed JSON payload from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON payload in request body';
    details = null;
  }

  // 2. Mongoose invalid ObjectId / CastError
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid value '${err.value}' for field '${err.path}'`;
    details = [{ field: err.path, message: `Invalid ${err.kind || 'value'}` }];
  }

  // 3. Mongoose Schema ValidationError
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Student data validation failed';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // 4. MongoDB Duplicate Key Error (E11000)
  if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_RECORD';
    const duplicatedFields = Object.keys(err.keyValue || err.keyPattern || {});
    const fieldList = duplicatedFields.join(', ') || 'unique field';
    message = `A student with this ${fieldList} already exists`;
    details = duplicatedFields.map((field) => ({
      field,
      value: err.keyValue ? err.keyValue[field] : undefined,
      message: `${field} must be unique`,
    }));
  }

  const responsePayload = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
  };

  if (env.nodeEnv === 'development' && statusCode >= 500) {
    responsePayload.error.stack = err.stack;
  }

  res.status(statusCode).json(responsePayload);
}

module.exports = errorHandler;
