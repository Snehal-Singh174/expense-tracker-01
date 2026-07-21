import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';

/**
 * Centralized error handler middleware. Mounted LAST after all routes.
 * Formats all errors as structured JSON: { error, code, status }
 */
export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: err.message,
      code: err.code,
      status: err.status,
    });
    return;
  }

  // Sequelize validation errors
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    res.status(409).json({
      error: 'A record with this value already exists',
      code: 'CONFLICT',
      status: 409,
    });
    return;
  }

  // Log unexpected errors
  console.error('[ERROR]', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    path: req.path,
    method: req.method,
  });

  res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
    status: 500,
  });
}
