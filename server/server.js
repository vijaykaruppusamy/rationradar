require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

require('./models/User');
require('./models/Shop');
require('./models/Stock');
require('./models/Report');
require('./models/Notification');

const app = express();

// Trust first proxy (Vercel, Nginx, Koyeb, etc.) so rate-limiter reads client IP safely.
app.set('trust proxy', 1);

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',')
      .map((origin) => origin.trim().replace(/\/$/, ''))
      .filter(Boolean)
  : null;

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || !allowedOrigins || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '1mb' }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts, please try again later.' },
});

app.use('/api', apiLimiter);

// Ensure MongoDB connection is ready before running API routes (important on serverless cold starts).
const ensureDb = async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error('Database connection error:', err.message);
    res.status(503).json({ message: 'Database connection unavailable' });
  }
};

app.get('/', (req, res) => {
  res.json({ message: 'RationRadar API running' });
});

app.get('/health', async (req, res) => {
  let dbState = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  if (dbState !== 'connected' && process.env.MONGO_URI) {
    try {
      await connectDB();
      dbState = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    } catch {
      dbState = 'error';
    }
  }
  res.json({
    ok: true,
    status: 'healthy',
    db: dbState,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', ensureDb);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/shops', require('./routes/shopRoutes'));
app.use('/api/stock', require('./routes/stockRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ message: 'CORS origin not allowed' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON request body' });
  }
  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
});

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDB()
    .catch((err) => {
      console.error('Initial MongoDB connection failed:', err.message);
      process.exit(1);
    })
    .then(() => {
      app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    });
}

module.exports = app;
