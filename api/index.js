const app = require('../src/app');
const connectDB = require('../src/config/db');

module.exports = async (req, res) => {
  try {
    await connectDB();
    return app(req, res);
  } catch (err) {
    console.error('Serverless handler error:', err.message);
    return res.status(500).json({
      success: false,
      statusCode: 500,
      message: 'Database connection failed',
    });
  }
};
