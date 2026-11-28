const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const OPENAPI_PATH = path.resolve(__dirname, '../../docs/openapi.yaml');

/**
 * Loads the OpenAPI 3.0 specification from docs/openapi.yaml.
 * @returns {object} Parsed OpenAPI specification object.
 */
function loadOpenApiSpec() {
  const fileContents = fs.readFileSync(OPENAPI_PATH, 'utf8');
  return yaml.load(fileContents);
}

const swaggerUiOptions = {
  explorer: true,
  customSiteTitle: 'APIForge – Student Records API Docs',
  customCss: `
    .swagger-ui .topbar { background-color: #0f172a; }
    .swagger-ui .topbar .download-url-wrapper { display: none; }
    .swagger-ui .info .title { color: #0f172a; }
  `,
};

module.exports = {
  loadOpenApiSpec,
  swaggerUiOptions,
  OPENAPI_PATH,
};
