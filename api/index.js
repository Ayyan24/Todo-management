const app = require('../src/app');
const connectDB = require('../src/config/db');

const NON_DB_PATHS = new Set(['/', '/api/health', '/api-docs', '/api-docs/', '/api-docs.json']);

const sanitizeErrorMessage = (message = '') =>
  String(message).replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_URI]');

module.exports = async (req, res) => {
  const requestPath = (req.url || '').split('?')[0];
  const needsDb = !NON_DB_PATHS.has(requestPath) && !requestPath.startsWith('/api-docs/');

  if (needsDb) {
    try {
      await connectDB();
    } catch (err) {
      const detail = sanitizeErrorMessage(err.message);
      console.error('Serverless DB connection error:', err.name, detail);
      return res.status(500).json({
        success: false,
        statusCode: 500,
        message: 'Database connection failed',
        error: err.name || 'DatabaseError',
        detail,
      });
    }
  }

  return app(req, res);
};
