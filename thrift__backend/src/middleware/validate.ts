import Joi from 'joi';
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';

/**
 * Creates a validation middleware for request body using Joi schema.
 * Rejects unknown fields and returns structured validation errors.
 */
export function validateBody(schema: Joi.ObjectSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.map((d) => d.message).join('; ');
      throw new AppError(details, 422, 'VALIDATION_ERROR');
    }

    req.body = value;
    next();
  };
}

/**
 * Creates a validation middleware for query parameters using Joi schema.
 */
export function validateQuery(schema: Joi.ObjectSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.map((d) => d.message).join('; ');
      throw new AppError(details, 422, 'VALIDATION_ERROR');
    }

    req.query = value;
    next();
  };
}
