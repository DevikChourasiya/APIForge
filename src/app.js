
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');

const env = require('./config/env');
const { loadOpenApiSpec, swaggerUiOptions } = require('./config/swagger');
const apiV1Routes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const openApiSpec = loadOpenApiSpec();

// Security & CORS middleware
app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);

app.use(
  cors({
    origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(','),
  })
);

// HTTP request logging (suppressed during automated tests)
if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}

// Body parsers
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Root welcome route
app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to APIForge – Student Records API',
    version: '1.0.0',
    links: {
      health: '/api/v1/health',
      students: '/api/v1/students',
      swaggerDocs: '/api-docs',
      openApiJson: '/api-docs.json',
    },
  });
});
app.use('/public', express.static(require('path').join(__dirname, 'public')));
// Swagger / OpenAPI Documentation
app.get('/api-docs.json', (_req, res) => {
  res.status(200).json(openApiSpec);
});

app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, swaggerUiOptions)
);

// Versioned API routes
app.use('/api/v1', apiV1Routes);

// 404 & global error handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
