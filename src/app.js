require('dotenv').config();

const fs = require('fs');
const path = require('path');
const cors = require('cors');
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
const errorHandler = require('./middlewares/error');
const { globalRateLimit } = require('./middlewares/rateLimit');
const apiRoutes = require('./routes');
const { errorResponse } = require('./utils/response');

const app = express();
app.set('trust proxy', 1);

const openApiPath = path.join(__dirname, '..', 'docs', 'himatika_openapi.yaml');
const openApiDocument = fs.existsSync(openApiPath)
  ? YAML.load(openApiPath)
  : null;

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));

if (openApiDocument) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));
} else {
  console.warn(`OpenAPI spec tidak ditemukan di ${openApiPath}; /api-docs dinonaktifkan.`);
}
app.use('/api/v1', globalRateLimit, apiRoutes);

app.use((req, res) =>
  errorResponse(res, 404, 'Endpoint tidak ditemukan'),
);
app.use(errorHandler);

module.exports = app;