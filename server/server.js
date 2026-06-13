// ─── LOAD ENVIRONMENT VARIABLES FIRST ────────────────────────────────────────
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const compression = require('compression');
const mongoSanitizeMiddleware = require('./middleware/mongoSanitize.middleware');
const xssMiddleware = require('./middleware/xss.middleware');
const hpp = require('hpp');
const path = require('path');

// ─── INTERNAL IMPORTS ─────────────────────────────────────────────────────────
const logger = require('./middleware/logger.middleware');
const { generalLimiter } = require('./middleware/rateLimit.middleware');
const { notFound, globalErrorHandler } = require('./middleware/error.middleware');
const { initScheduledJobs } = require('./utils/scheduledJobs');

// ─── ROUTE IMPORTS ────────────────────────────────────────────────────────────
const authRoutes = require('./routes/auth.routes');
const courseRoutes = require('./routes/course.routes');
const lectureRoutes = require('./routes/lecture.routes');
const enrollmentRoutes = require('./routes/enrollment.routes');
const quizRoutes = require('./routes/quiz.routes');
const progressRoutes = require('./routes/progress.routes');
const certificateRoutes = require('./routes/certificate.routes');
const adminRoutes = require('./routes/admin.routes');

// ─── VALIDATE CRITICAL ENV VARS ───────────────────────────────────────────────
const requiredEnv = [
  'MONGO_URI',
  'JWT_SECRET',
  'REFRESH_TOKEN_SECRET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'NODEMAILER_USER',
  'NODEMAILER_PASS',
  'CLIENT_URL',
];

requiredEnv.forEach((key) => {
  if (!process.env[key]) {
    console.error(`❌ Missing required environment variable: ${key}`);
    process.exit(1);
  }
});

// ─── CREATE EXPRESS APP ───────────────────────────────────────────────────────
const app = express();
app.set('trust proxy', 1);

// ═════════════════════════════════════════════════════════════════════════════
// SECURITY MIDDLEWARE
// ═════════════════════════════════════════════════════════════════════════════

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

// CORS — parse allowed origins from env
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
  : [process.env.CLIENT_URL];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error(`CORS: Origin ${origin} not allowed`), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['X-Total-Count'],
    optionsSuccessStatus: 200,
  })
);

// ═════════════════════════════════════════════════════════════════════════════
// BODY PARSING & COOKIES
// ═════════════════════════════════════════════════════════════════════════════

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// ═════════════════════════════════════════════════════════════════════════════
// PERFORMANCE MIDDLEWARE
// ═════════════════════════════════════════════════════════════════════════════

app.use(
  compression({
    filter: (req, res) => {
      if (req.headers['x-no-compression']) return false;
      return compression.filter(req, res);
    },
    level: 6,
  })
);

// ═════════════════════════════════════════════════════════════════════════════
// LOGGING
// ═════════════════════════════════════════════════════════════════════════════

app.use(logger);

// ═════════════════════════════════════════════════════════════════════════════
// DATA SANITIZATION
// ═════════════════════════════════════════════════════════════════════════════

// Prevent MongoDB operator injection
app.use(mongoSanitizeMiddleware);

// Prevent XSS
app.use(xssMiddleware);

// Prevent HTTP Parameter Pollution
app.use(
  hpp({
    whitelist: ['sort', 'page', 'limit', 'category', 'tags', 'status'],
  })
);

// ═════════════════════════════════════════════════════════════════════════════
// RATE LIMITING
// ═════════════════════════════════════════════════════════════════════════════

app.use('/api', generalLimiter);

// ═════════════════════════════════════════════════════════════════════════════
// HEALTH CHECK
// ═════════════════════════════════════════════════════════════════════════════

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'OK',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    memory: {
      heapUsed: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB`,
      heapTotal: `${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)} MB`,
    },
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// API ROUTES
// ═════════════════════════════════════════════════════════════════════════════

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/lectures', lectureRoutes);
app.use('/api/enrollment', enrollmentRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/admin', adminRoutes);

// ─── API ROOT ─────────────────────────────────────────────────────────────────
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'LMS Platform API',
    version: '1.0.0',
    docs: `${process.env.CLIENT_URL}/api-docs`,
    endpoints: {
      auth: '/api/auth',
      courses: '/api/courses',
      lectures: '/api/lectures',
      enrollment: '/api/enrollment',
      quiz: '/api/quiz',
      progress: '/api/progress',
      certificates: '/api/certificates',
      admin: '/api/admin',
      health: '/api/health',
    },
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SERVE FRONTEND IN PRODUCTION
// ═════════════════════════════════════════════════════════════════════════════

if (process.env.NODE_ENV === 'production') {
  const clientBuildPath = path.join(__dirname, '../client/dist');
  app.use(express.static(clientBuildPath));

  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(clientBuildPath, 'index.html'));
    }
  });
}

// ═════════════════════════════════════════════════════════════════════════════
// 404 & GLOBAL ERROR HANDLER
// ═════════════════════════════════════════════════════════════════════════════

app.use(notFound);
app.use(globalErrorHandler);

// ═════════════════════════════════════════════════════════════════════════════
// DATABASE CONNECTION
// ═════════════════════════════════════════════════════════════════════════════

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB connected: ${conn.connection.host}`);

    mongoose.connection.on('connected', () => {
      console.log('📦 Mongoose: connected');
    });

    mongoose.connection.on('error', (err) => {
      console.error('❌ Mongoose error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️  Mongoose: disconnected');
    });
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  }
};

// ═════════════════════════════════════════════════════════════════════════════
// START SERVER
// ═════════════════════════════════════════════════════════════════════════════

const startServer = async () => {
  await connectDB();

  const PORT = process.env.PORT || 5000;
  const server = app.listen(PORT, () => {
    console.log('');
    console.log('════════════════════════════════════════');
    console.log('🚀 LMS Server running');
    console.log(`   Port      : ${PORT}`);
    console.log(`   Mode      : ${process.env.NODE_ENV}`);
    console.log(`   Client    : ${process.env.CLIENT_URL}`);
    console.log(`   Health    : http://localhost:${PORT}/api/health`);
    console.log('════════════════════════════════════════');
    console.log('');
  });

  initScheduledJobs();

  const shutdown = async (signal) => {
    console.log(`\n⚠️  ${signal} received — shutting down gracefully...`);

    server.close(async () => {
      console.log('🔌 HTTP server closed');

      try {
        await mongoose.connection.close();
        console.log('📦 MongoDB connection closed');
      } catch (err) {
        console.error('MongoDB close error:', err.message);
      }

      console.log('👋 Goodbye!');
      process.exit(0);
    });

    setTimeout(() => {
      console.error('❌ Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise);
    console.error('   Reason:', reason);

    if (process.env.NODE_ENV === 'production') {
      server.close(() => process.exit(1));
    }
  });

  process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception:', err.message);
    console.error(err.stack);
    process.exit(1);
  });

  return server;
};

startServer();

module.exports = app;