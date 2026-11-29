
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const OPENAPI_PATH = path.resolve(__dirname, '../../docs/openapi.yaml');

function loadOpenApiSpec() {
  const fileContents = fs.readFileSync(OPENAPI_PATH, 'utf8');
  return yaml.load(fileContents);
}

const swaggerUiOptions = {
  explorer: true,
  customSiteTitle: 'APIForge – Student Records API Docs',
  customCss: `
    .swagger-ui .topbar {
      background-color: #0f172a;
    }

    .swagger-ui .topbar .download-url-wrapper {
      display: none;
    }

    .swagger-ui .info .title {
      color: #0f172a;
    }

    .devik-watermark {
      position: fixed;
      right: 20px;
      bottom: 18px;
      z-index: 9999;
      padding: 9px 16px;
      color: #ffffff;
      background: #0f172a;
      border: 1px solid #475569;
      border-radius: 999px;
      font-family: Arial, sans-serif;
      font-size: 13px;
      font-weight: 700;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
      pointer-events: none;
    }
  `,
  customJs: [
    'data:text/javascript;charset=utf-8,' +
    encodeURIComponent(
      "document.addEventListener('DOMContentLoaded', function () {" +
      "const watermark = document.createElement('div');" +
      "watermark.className = 'devik-watermark';" +
      "watermark.textContent = '© Devik Chourasiya';" +
      "document.body.appendChild(watermark);" +
      '});'
    )
  ],
};

module.exports = {
  loadOpenApiSpec,
  swaggerUiOptions,
  OPENAPI_PATH,
};
