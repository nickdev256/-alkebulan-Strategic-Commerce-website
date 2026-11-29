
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
import teamRoutes from './routes/teamRoutes.js'; // NEW: Team management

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

app.use(
  cors({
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
    ],

    optionsSuccessStatus: 204,
  })
);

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
// PUBLIC FORM LIMITS
// ==========================================

// The contact and newsletter forms send an email to the address typed in,
// so they get much tighter limits than the rest of the API. Without these,
// a bot could use the forms to send emails from our domain to strangers.
const formLimitMessage = {
  success: false,
  message: 'Too many submissions. Please try again later.',
};

// Per visitor: 5 submissions an hour.
const formLimitPerIp = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: formLimitMessage,
});

// Per email address: 3 a day, whichever IP the requests come from, so one
// person's inbox can't be flooded from many machines.
const formLimitPerEmail = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: 3,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: formLimitMessage,
  keyGenerator: (req) =>
    `email:${String(req.body?.email ?? '').trim().toLowerCase()}`,
  skip: (req) => !req.body?.email,
});

// Only the public form submissions are limited, not the newsletter's
// admin and unsubscribe endpoints. app.post matches these exact paths
// and then hands the request on to the routes below.
app.post(['/api/contact', '/api/newsletter'], formLimitPerIp, formLimitPerEmail);

// ==========================================
// CONTACT ROUTES
// ==========================================

app.use('/api/contact', contactRoutes);

// ==========================================
// ALL NEWSLETTER ROUTES
// ==========================================

// PUBLIC NEWSLETTER ENDPOINTS:
//
// POST /api/newsletter
// GET  /api/newsletter/unsubscribe
// POST /api/newsletter/unsubscribe
//
// PROTECTED ADMIN ENDPOINTS:
//
// GET    /api/newsletter/admin/subscribers
// PATCH  /api/newsletter/admin/subscribers/:id/unsubscribe
// GET    /api/newsletter/admin/campaigns
// GET    /api/newsletter/admin/campaigns/:id
// POST   /api/newsletter/admin/campaigns
// PUT    /api/newsletter/admin/campaigns/:id
// POST   /api/newsletter/admin/campaigns/:id/publish
// POST   /api/newsletter/admin/campaigns/:id/test
// DELETE /api/newsletter/admin/campaigns/:id
//
// All newsletter endpoints are registered in
// newsletterRoutes.js.

app.use('/api/newsletter', newsletterRoutes);

// ==========================================
// ADMINISTRATOR MANAGEMENT
// ==========================================

app.use('/api/admin', adminRoutes);

// ==========================================
// TEAM MANAGEMENT - NEW
// ==========================================

// GET    /api/team
// GET    /api/team/:id
// POST   /api/team
// PUT    /api/team/:id
// DELETE /api/team/:id

app.use('/api/team', teamRoutes);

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
  console.log('Team management routes: registered'); // NEW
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
