import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

interface Config {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  jwtSecret: string;
}

function loadConfig(): Config {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const port = parseInt(process.env.PORT || '4011', 10);
  const databaseUrl = process.env.DATABASE_URL;
  const jwtSecret = process.env.JWT_SECRET;

  const errors: string[] = [];

  if (!databaseUrl) {
    errors.push('DATABASE_URL is required');
  }
  if (!jwtSecret || jwtSecret.length < 32) {
    errors.push('JWT_SECRET is required and must be at least 32 characters');
  }
  if (isNaN(port) || port < 1 || port > 65535) {
    errors.push('PORT must be a valid port number (1-65535)');
  }

  if (errors.length > 0) {
    console.error('Configuration errors:', errors);
    process.exit(1);
  }

  return {
    nodeEnv,
    port,
    databaseUrl: databaseUrl!,
    jwtSecret: jwtSecret!,
  };
}

export const config = loadConfig();
