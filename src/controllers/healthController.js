const { getConnectionState } = require('../config/db');
const AppError = require('../utils/AppError');

/**
 * GET /api/v1/health
 * Returns API health metadata and MongoDB connection state.
 */
function getHealth(_req, res, next) {
  const dbState = getConnectionState();

  if (dbState !== 'connected') {
    return next(
      new AppError(
        `Database is currently ${dbState}`,
        503,
        'DATABASE_UNAVAILABLE',
        { database: dbState }
      )
    );
  }

  return res.status(200).json({
    success: true,
    message: 'APIForge Student Records API is healthy',
    data: {
      status: 'ok',
      database: dbState,
      uptimeSeconds: Number(process.uptime().toFixed(2)),
      timestamp: new Date().toISOString(),
    },
  });
}

module.exports = {
  getHealth,
};
