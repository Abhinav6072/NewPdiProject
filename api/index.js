const { app, ensureDbConnected } = require('../backend/server');

module.exports = async (req, res) => {
  try {
    if (
      process.env.NODE_ENV === 'production' &&
      (!process.env.JWT_ACCESS_SECRET || process.env.JWT_ACCESS_SECRET.includes('your_'))
    ) {
      return res.status(500).json({
        message: 'Server configuration error: JWT_ACCESS_SECRET must be set in Vercel Environment Variables.',
      });
    }

    await ensureDbConnected();
    return app(req, res);
  } catch (err) {
    console.error('Vercel API handler error:', err);
    return res.status(500).json({
      message: 'Service initialization error',
      error: err.message,
    });
  }
};
