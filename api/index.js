const mongoose = require('mongoose');
const { app } = require('../backend/server');
const { seedDefaults } = require('../backend/utils/seed');

let cachedPromise = global._pdiMongoosePromise || null;
let seeded = global._pdiSeeded || false;

async function ensureConnected() {
  if (mongoose.connection.readyState === 1 && seeded) {
    return;
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri || mongoUri.includes('<')) {
    throw new Error('MONGODB_URI environment variable is missing or invalid in Vercel settings.');
  }

  if (mongoose.connection.readyState !== 1) {
    if (!cachedPromise) {
      cachedPromise = mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 10000,
      }).catch((err) => {
        cachedPromise = null;
        global._pdiMongoosePromise = null;
        throw err;
      });
      global._pdiMongoosePromise = cachedPromise;
    }
    await cachedPromise;
  }

  if (!seeded) {
    await seedDefaults();
    seeded = true;
    global._pdiSeeded = true;
  }
}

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

    await ensureConnected();
    return app(req, res);
  } catch (err) {
    console.error('Vercel API handler error:', err);
    return res.status(500).json({
      message: 'Service initialization error',
      error: err.message,
    });
  }
};
