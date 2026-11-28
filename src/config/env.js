const dotenv = require('dotenv');

dotenv.config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5001,
  mongodbUri:
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/apiforge_students',
  mongodbTestUri:
    process.env.MONGODB_TEST_URI ||
    'mongodb://127.0.0.1:27017/apiforge_students_test',
  corsOrigin: process.env.CORS_ORIGIN || '*',
};

module.exports = env;
