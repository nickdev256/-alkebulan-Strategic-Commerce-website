
import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

// ==========================================
// ROUTE IMPORTS
// ==========================================

import contactRoutes from './routes/contactRoutes.js';
import newsletterRoutes from './routes/newsletterRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import teamRoutes from './routes/teamRoutes.js';
import websiteContentRoutes from './routes/websiteContentRoutes.js';
import partnerRoutes from './routes/partnerRoutes.js';

// ==========================================
// APP CONFIGURATION
// ==========================================

const app = express();

const PORT = Number(process.env.PORT) || 5000;
const isProduction = process.env.NODE_ENV === 'production';

// ==========================================
// TRUST PROXY
// ==========================================

if (isProduction) {
  app.set('trust proxy', 1);
}

// ==========================================
// SECURITY HEADERS
// ==========================================

app.use(helmet());

// ==========================================
// CORS CONFIGURATION
// ==========================================

const normalizeOrigin = (origin) => {
  if (!origin) return null;
  return origin.trim().replace(/\/+$/, '');
};

const allowedOrigins = [
  'https://www.alkebulan-global.com',
  'https://alkebulan-global.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...(process.env.FRONTEND_URL || '').split(','),
  ...(process.env.FRONTEND_URLS || '').split(','),
]
  .map(normalizeOrigin)
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = normalizeOrigin(origin);

    if (allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    console.error('Blocked CORS origin:', origin);

    return callback(
      new Error(`Origin not allowed by CORS: ${origin}`)
    );
  },

  credentials: true,

  methods: [
    'GET',
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
    'OPTIONS',
  ],

  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'Accept',
    'Cache-Control',
    'Pragma',
  ],

  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));

// ==========================================
// REQUEST PARSING
// ==========================================

app.use(
  express.json({
    limit: '5mb',
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: '5mb',
  })
);

// ==========================================
// GLOBAL API RATE LIMITING
// ==========================================

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,

  // Exclude administrator OTP endpoints
  // from the global API rate limiter.
  skip: (req) => {
    return req.path.startsWith('/admin/auth/otp/');
  },

  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
});

app.use('/api', globalLimiter);

// ==========================================
// HEALTH CHECK
// ==========================================

app.get('/api/health', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Alkebulan Global API is running.',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// PUBLIC FORM RATE LIMITING
// ==========================================

const formLimitMessage = {
  success: false,
  message: 'Too many submissions. Please try again later.',
};

// Five submissions per IP per hour.
const formLimitPerIp = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: formLimitMessage,
});

// Three submissions per email per day.
const formLimitPerEmail = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: 3,
  standardHeaders: 'draft-8',
  legacyHeaders: false,

  keyGenerator: (req) =>
    `email:${String(req.body?.email ?? '').trim().toLowerCase()}`,

  skip: (req) => !req.body?.email,
});

// Apply public form limits.
app.post(
  ['/api/contact', '/api/newsletter'],
  formLimitPerIp,
  formLimitPerEmail
);

// ==========================================
// CONTACT ROUTES
// ==========================================

app.use('/api/contact', contactRoutes);

// ==========================================
// NEWSLETTER ROUTES
// ==========================================

app.use('/api/newsletter', newsletterRoutes);

// ==========================================
// ADMINISTRATOR ROUTES
// ==========================================

// Includes administrator authentication,
// permissions, dashboard and CMS management.
//
// Strategic Partners administration must be
// registered inside adminRoutes.js:
//
// GET    /api/admin/partners
// POST   /api/admin/partners
// PUT    /api/admin/partners/:id
// DELETE /api/admin/partners/:id

app.use('/api/admin', adminRoutes);

// ==========================================
// TEAM MANAGEMENT ROUTES
// ==========================================

app.use('/api/team', teamRoutes);

// ==========================================
// WEBSITE CONTENT CMS ROUTES
// ==========================================

app.use('/api/content', websiteContentRoutes);

// ==========================================
// STRATEGIC PARTNERS PUBLIC ROUTES
// ==========================================

// Public published partners:
//
// GET /api/partners
//
// This route should return published partner
// organisations for the public website.
//
// Administrator management remains under:
// /api/admin/partners

app.use('/api/partners', partnerRoutes);

// ==========================================
// UNKNOWN API ROUTES
// ==========================================

app.use('/api', (req, res) => {
  return res.status(404).json({
    success: false,
    message: 'API endpoint not found.',
    path: req.originalUrl,
    method: req.method,
  });
});

// ==========================================
// CENTRAL ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {
  console.error('Server error:', {
    message: err.message,
    path: req.originalUrl,
    method: req.method,
  });

  if (err.message?.startsWith('Origin not allowed by CORS:')) {
    return res.status(403).json({
      success: false,
      message: 'This website is not authorised to access the API.',
    });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'The submitted request is too large.',
    });
  }

  if (
    err instanceof SyntaxError &&
    err.status === 400 &&
    'body' in err
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request body.',
    });
  }

  return res.status(500).json({
    success: false,
    message: 'An internal server error occurred.',
  });
});

// ==========================================
// START SERVER
// ==========================================

const server = app.listen(PORT, () => {
  console.log('==========================================');
  console.log('ALKEBULAN GLOBAL API');
  console.log('==========================================');

  console.log(`Port: ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);

  console.log('Contact routes: registered');
  console.log('Newsletter routes: registered');
  console.log('Administrator routes: registered');
  console.log('Team management routes: registered');
  console.log('Website content CMS routes: registered');
  console.log('Strategic Partners public routes: registered');

  console.log('Global API rate limiting: enabled');
  console.log('Admin OTP routes: excluded from global rate limiting');
  console.log('Public form rate limiting: enabled');

  console.log('CORS: configured');

  console.log('==========================================');
});

// ==========================================
// SERVER ERROR HANDLING
// ==========================================

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use.`);
  } else {
    console.error('Server startup error:', error);
  }

  process.exit(1);
});

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

let isShuttingDown = false;

const shutdown = (signal) => {
  if (isShuttingDown) return;

  isShuttingDown = true;

  console.log(`${signal} received. Closing server...`);

  const forceShutdown = setTimeout(() => {
    console.error('Forced server shutdown.');
    process.exit(1);
  }, 10000);

  forceShutdown.unref();

  server.close((error) => {
    clearTimeout(forceShutdown);

    if (error) {
      console.error('Error closing server:', error);
      process.exit(1);
    }

    console.log('Server closed successfully.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

export default app;
