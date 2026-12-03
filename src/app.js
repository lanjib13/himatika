require('dotenv').config();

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
const openApiDocument = YAML.load(
  path.join(__dirname, '..', 'docs', 'himatika_openapi.yaml'),
);

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));
app.use('/api/v1', globalRateLimit, apiRoutes);

app.use((req, res) =>
  errorResponse(res, 404, 'Endpoint tidak ditemukan'),
);
app.use(errorHandler);

module.exports = app;