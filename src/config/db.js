const mongoose = require('mongoose');
const env = require('./env');

/**
 * Establishes a MongoDB connection using Mongoose.
 * @param {string} [uri] - Optional MongoDB URI override (useful for tests).
 * @returns {Promise<mongoose.Connection>}
 */
async function connectDB(uri = env.mongodbUri) {
  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
    autoIndex: true,
  });

  if (env.nodeEnv !== 'test') {
    console.log(
      `[MongoDB] Connected: ${connection.connection.host}/${connection.connection.name}`
    );
  }

  return connection.connection;
}

/**
 * Cleanly closes the active Mongoose connection.
 * @returns {Promise<void>}
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    if (env.nodeEnv !== 'test') {
      console.log('[MongoDB] Connection closed');
    }
  }
}

/**
 * Returns a human-readable connection state string.
 * @returns {string}
 */
function getConnectionState() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}

module.exports = {
  connectDB,
  disconnectDB,
  getConnectionState,
};
