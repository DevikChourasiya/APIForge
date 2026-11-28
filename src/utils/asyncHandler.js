/**
 * Wraps an async Express route handler and forwards rejected promises to next().
 * @param {Function} fn - Async Express middleware or controller function.
 * @returns {Function}
 */
function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
