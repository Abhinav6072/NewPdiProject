require('dotenv').config({ path: __dirname + '/.env' });
const path = require('path');
const fs = require('fs');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const bookingRoutes = require('./routes/booking');
const inspectionRoutes = require('./routes/inspections');
const reportRoutes = require('./routes/reports');
const paymentRoutes = require('./routes/payments');
const aiRoutes = require('./routes/ai');
const adminRoutes = require('./routes/admin');
const portalRoutes = require('./routes/portal');
const couponRoutes = require('./routes/coupons');
const uploadRoutes = require('./routes/upload');
const { seedDefaults } = require('./utils/seed');

function createApp() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);

  app.use(helmet({
    crossOriginResourcePolicy: false,
    contentSecurityPolicy: isProd ? {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
        connectSrc: ["'self'", 'https://res.cloudinary.com'],
      },
    } : false,
  }));

  const envOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const vercelOrigins = [
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : '',
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '',
  ].filter(Boolean);

  const brandOrigins = [
    'https://pdi360point.in',
    'https://www.pdi360point.in',
    'https://pdi360points.in',
    'https://www.pdi360points.in',
    'https://pdi360points.com',
    'https://www.pdi360points.com',
  ];

  const allowedOrigins = Array.from(new Set([...envOrigins, ...vercelOrigins, ...brandOrigins]));

  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  }));

  app.use(express.json({ limit: '10mb' }));
  app.use(cookieParser());

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many authentication attempts, please try again later.' },
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/inspections', inspectionRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/portal', portalRoutes);
  app.use('/api/coupons', couponRoutes);
  app.use('/api/upload', uploadRoutes);

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      env: process.env.NODE_ENV || 'development',
      dbConnected: mongoose.connection.readyState === 1,
      timestamp: new Date().toISOString(),
    });
  });

  // Serve built React SPA when deploying backend + frontend as a single service
  const frontendDistPath = path.resolve(__dirname, '../frontend/dist');
  if ((isProd || process.env.SERVE_FRONTEND === 'true') && fs.existsSync(frontendDistPath)) {
    app.use(express.static(frontendDistPath, { maxAge: '7d', index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(frontendDistPath, 'index.html'));
    });
  }

  app.use((err, req, res, next) => {
    console.error('Unhandled error:', err.message);
    res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
  });

  return app;
}

const app = createApp();

async function ensureDbConnected() {
  if (mongoose.connection.readyState === 1 && global._pdiBackendSeeded) {
    return;
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri || mongoUri.includes('<')) {
    throw new Error('MONGODB_URI environment variable is missing or invalid.');
  }

  if (mongoose.connection.readyState !== 1) {
    if (!global._pdiBackendDbPromise) {
      global._pdiBackendDbPromise = mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 10000,
      }).catch((err) => {
        global._pdiBackendDbPromise = null;
        throw err;
      });
    }
    await global._pdiBackendDbPromise;
  }

  if (!global._pdiBackendSeeded) {
    await seedDefaults();
    global._pdiBackendSeeded = true;
  }
}

if (require.main === module) {
  if (
    process.env.NODE_ENV === 'production' &&
    (!process.env.JWT_ACCESS_SECRET || process.env.JWT_ACCESS_SECRET.includes('your_'))
  ) {
    console.error('FATAL: Strong JWT_ACCESS_SECRET / JWT_REFRESH_SECRET required in production.');
    process.exit(1);
  }

  const mongoUri = process.env.MONGODB_URI && !process.env.MONGODB_URI.includes('<')
    ? process.env.MONGODB_URI
    : 'mongodb://127.0.0.1:27017/pdi_dev';

  mongoose.connect(mongoUri)
    .then(async () => {
      console.log('MongoDB connected');
      await seedDefaults();
    })
    .catch((err) => {
      console.error('MongoDB connection error:', err.message);
    });

  const PORT = process.env.PORT || 5003;
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

module.exports = { app, createApp, ensureDbConnected };
