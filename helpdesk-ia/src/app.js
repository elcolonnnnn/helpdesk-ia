const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const env = require('./config/env');
const openapi = require('./docs/openapi');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const limitMessage = (message) => ({ error: { code: 'TOO_MANY_REQUESTS', message } });

function createApp(options = {}) {
  const app = express();

  // Limitadores (configurables para poder probarlos de forma aislada)
  const limiters = {
    login: rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: options.loginMax ?? env.loginRateMax,
      standardHeaders: true,
      legacyHeaders: false,
      message: limitMessage('Demasiados intentos de inicio de sesión. Intenta más tarde.'),
    }),
    ai: rateLimit({
      windowMs: 60 * 60 * 1000,
      limit: options.aiMax ?? env.aiRateMax,
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => `user-${req.user.id}`, // límite por usuario autenticado
      message: limitMessage('Límite de sugerencias de IA alcanzado. Intenta más tarde.'),
    }),
  };

  app.use(helmet()); // cabeceras seguras + Content-Security-Policy
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || env.corsOrigins.includes(origin)), // lista blanca
    })
  );
  app.use(express.json({ limit: '10kb' }));

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi));
  app.use('/api/auth', require('./routes/auth')(limiters));
  app.use('/api/tickets', require('./routes/tickets')(limiters));
  app.use('/api/users', require('./routes/users'));

  app.use(express.static(path.join(__dirname, '..', 'public'))); // cliente web mínimo (la "vista")

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
