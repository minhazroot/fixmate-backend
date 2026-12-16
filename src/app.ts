import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { toNodeHandler } from 'better-auth/node';

import { auth } from './config/auth.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { issueToken } from './middlewares/auth.js';
import router from './routes/api.js';
import { webhook } from './controllers/api.js';
import { notFound, errors } from './utils/http.js';

export const app = express();

// Security configuration
app.disable('x-powered-by');

if (env.TRUST_PROXY_HOPS > 0) {
  app.set('trust proxy', env.TRUST_PROXY_HOPS);
}

app.use(helmet());

// MongoDB connection for Vercel
if (process.env.VERCEL === '1') {
  let connection: Promise<void> | undefined;

  app.use(async (_req, _res, next) => {
    try {
      await (connection ??= connectDB());
      next();
    } catch (error) {
      connection = undefined;
      next(error);
    }
  });
}

// CORS configuration
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Stripe webhook - before JSON middleware
app.post(
  '/api/payments/webhook',
  express.raw({
    type: 'application/json',
    limit: '256kb',
  }),
  webhook
);

// Authentication rate limiting
app.use(
  '/api/auth',
  rateLimit({
    windowMs: 60_000,
    limit: 50,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// BetterAuth and JWT routes
app.get('/api/auth/token', issueToken);
app.all('/api/auth/*splat', toNodeHandler(auth));

// JSON middleware
app.use(express.json({ limit: '250kb' }));

// Main API routes
app.use(
  '/api',
  rateLimit({
    windowMs: 60_000,
    limit: 180,
    standardHeaders: true,
    legacyHeaders: false,
  }),
  router
);

// Root endpoint
app.get('/', (_req, res) =>
  res.json({
    name: 'FixMate API',
    health: '/api/health',
  })
);

// Error handling
app.use(notFound);
app.use(errors);

// Vercel serverless export
export default app;