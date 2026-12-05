const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');

const env = require('./config/env');
const swaggerSpec = require('./config/swagger');
const routes = require('./routes');
const { apiLimiter } = require('./middleware/rateLimiter.middleware');
const { notFound, errorHandler } = require('./middleware/error.middleware');

const app = express();

// Trust reverse proxy headers (Render, Railway, Nginx) for accurate rate limiting
app.set('trust proxy', 1);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the Todo Management REST API',
    docs: '/api-docs',
    health: '/api/health',
  });
});

app.get('/api-docs.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

const swaggerUiOptions = process.env.VERCEL
  ? {
      customCssUrl: 'https://unpkg.com/swagger-ui-dist@5.36.0/swagger-ui.css',
      customJs: [
        'https://unpkg.com/swagger-ui-dist@5.36.0/swagger-ui-bundle.js',
        'https://unpkg.com/swagger-ui-dist@5.36.0/swagger-ui-standalone-preset.js',
      ],
    }
  : {};

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions));

app.use('/api', apiLimiter, routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
