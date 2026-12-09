'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const config = require('./config');
const requestContext = require('./middleware/requestContext');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const prisma = require('./config/prisma');

function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.set('query parser', 'simple');

  app.use(requestContext);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, cb) {
        // Allow non-browser clients (no Origin header) and configured frontends
        if (!origin || config.corsOrigins.includes(origin)) return cb(null, true);
        return cb(new Error('CORS_NOT_ALLOWED'));
      },
      credentials: true,
      exposedHeaders: ['X-Request-Id', 'RateLimit', 'RateLimit-Policy', 'Content-Disposition'],
    })
  );
  // Raw body is kept for webhook signature verification
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, res, buf) => {
        req.rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  if (!config.isTest) app.use(morgan(config.isProd ? 'combined' : 'dev'));

  app.get('/health', async (req, res) => {
    let db = 'up';
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      db = 'down';
    }
    res.status(db === 'up' ? 200 : 503).json({ status: db === 'up' ? 'ok' : 'degraded', db, time: new Date() });
  });

  // API documentation (Swagger UI + raw OpenAPI 3.1 spec)
  if (config.docsEnabled) {
    const swaggerUi = require('swagger-ui-express');
    const spec = require('./docs/openapi').build();
    app.get('/api/docs/openapi.json', (req, res) => res.json(spec));
    app.use(
      '/api/docs',
      (req, res, next) => {
        res.removeHeader('Content-Security-Policy'); // Swagger UI uses inline styles
        next();
      },
      swaggerUi.serve,
      swaggerUi.setup(spec, { customSiteTitle: 'TEMA NEXUS API' })
    );
  }

  app.use('/api/v1', apiLimiter, require('./routes'));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
