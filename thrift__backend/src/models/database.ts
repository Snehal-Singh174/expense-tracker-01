import { Sequelize } from 'sequelize';
import { config } from '../config';

export const sequelize = new Sequelize(config.databaseUrl, {
  dialect: 'postgres',
  logging: config.nodeEnv === 'development' ? (msg: string) => console.log('[SQL]', msg) : false,
  pool: {
    max: 10,
    min: 2,
    acquire: 30000,
    idle: 10000,
  },
  define: {
    underscored: true,
    timestamps: true,
  },
});

/**
 * Connects to PostgreSQL with retry logic (up to 5 attempts, exponential backoff).
 * Exits the process if all attempts fail.
 */
export async function connectDatabase(): Promise<void> {
  const maxRetries = 5;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await sequelize.authenticate();
      console.log(`[DB] Connected to PostgreSQL (attempt ${attempt})`);
      return;
    } catch (err: any) {
      console.error(`[DB] Connection attempt ${attempt}/${maxRetries} failed:`, err.message);
      if (attempt === maxRetries) {
        console.error('[DB] All connection attempts exhausted. Exiting.');
        process.exit(1);
      }
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 16000);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

/**
 * Syncs all registered models with the database.
 * Creates tables if they don't exist (alter: false in production).
 */
export async function syncDatabase(): Promise<void> {
  try {
    await sequelize.sync({ alter: config.nodeEnv === 'development' });
    console.log('[DB] Schema synchronized');
  } catch (err: any) {
    console.error('[DB] Schema sync failed:', err.message);
    process.exit(1);
  }
}
