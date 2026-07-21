import express from 'express';
import { config } from './config';
import { connectDatabase, syncDatabase } from './models';
import { errorHandler } from './middleware/errorHandler';
import { runSeed } from './seed';
import authRouter from './routes/auth';
import expensesRouter from './routes/expenses';
import summaryRouter from './routes/summary';

const app = express();
let seeded = false;

// Body parser
app.use(express.json({ limit: '1mb' }));

// CORS — allow the Render frontend and localhost dev origins
const ALLOWED_ORIGINS = [
  /\.onrender\.com$/,       // any onrender.com subdomain (covers all Render deploys)
  /^http:\/\/localhost/,    // local dev
  /^http:\/\/127\.0\.0\.1/, // local dev
];

app.use((req, res, next) => {
  const origin = req.headers.origin || '';
  const allowed = ALLOWED_ORIGINS.some((pattern) => pattern.test(origin));
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  }
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// Health check — available after startup
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', seeded });
});

// Routes
app.use('/api/auth', authRouter);
app.use('/api/expenses', summaryRouter); // summary/export must come before CRUD to avoid /:id conflicts
app.use('/api/expenses', expensesRouter);

// Centralized error handler (MUST be last)
app.use(errorHandler);

// Unhandled rejection / uncaught exception handlers
process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED_REJECTION]', reason);
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT_EXCEPTION]', err);
  process.exit(1);
});

/**
 * Server startup sequence:
 * 1. Connect to DB (retry up to 5 times)
 * 2. Sync schema (create tables)
 * 3. Run startup seed (demo users + sample data)
 * 4. Start HTTP server
 */
async function start(): Promise<void> {
  // 1. Connect to database
  await connectDatabase();

  // 2. Sync schema
  await syncDatabase();

  // 3. Run seed (never crashes server)
  try {
    seeded = await runSeed();
  } catch (err: any) {
    console.error('[SEED] Seed failed:', err.message);
    seeded = false;
  }

  // 4. Start HTTP server
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`[SERVER] Thrift Backend listening on port ${config.port}`);
    console.log(`[SERVER] Seed status: ${seeded ? 'success' : 'failed'}`);
  });
}

start().catch((err) => {
  console.error('[FATAL] Server failed to start:', err);
  process.exit(1);
});

export default app;
