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

// Preflight handler — responds 204 with no CORS headers (nginx adds them)
app.options('*', (_req, res) => res.sendStatus(204));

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
