import { Request, Response, NextFunction } from 'express';
import { validateBody, validateQuery } from '../../src/middleware/validate';
import Joi from 'joi';
import { AppError } from '../../src/utils/AppError';

describe('validateBody', () => {
  const schema = Joi.object({
    name: Joi.string().min(1).required(),
    age: Joi.number().integer().min(0).required(),
  });

  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: jest.MockedFunction<NextFunction>;

  beforeEach(() => {
    mockReq = { body: {} };
    mockRes = {};
    mockNext = jest.fn();
  });

  it('calls next with valid body', () => {
    mockReq.body = { name: 'John', age: 25 };
    validateBody(schema)(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalled();
  });

  it('strips unknown fields', () => {
    mockReq.body = { name: 'John', age: 25, extra: 'bad' };
    validateBody(schema)(mockReq as Request, mockRes as Response, mockNext);
    expect(mockReq.body).toEqual({ name: 'John', age: 25 });
  });

  it('throws VALIDATION_ERROR for missing required fields', () => {
    mockReq.body = { name: 'John' };
    expect(() => {
      validateBody(schema)(mockReq as Request, mockRes as Response, mockNext);
    }).toThrow(AppError);
    try {
      validateBody(schema)(mockReq as Request, mockRes as Response, mockNext);
    } catch (e: any) {
      expect(e.status).toBe(422);
      expect(e.code).toBe('VALIDATION_ERROR');
    }
  });

  it('throws VALIDATION_ERROR for invalid data types', () => {
    mockReq.body = { name: 'John', age: 'not-a-number' };
    expect(() => {
      validateBody(schema)(mockReq as Request, mockRes as Response, mockNext);
    }).toThrow(AppError);
  });

  it('throws VALIDATION_ERROR for empty name', () => {
    mockReq.body = { name: '', age: 25 };
    expect(() => {
      validateBody(schema)(mockReq as Request, mockRes as Response, mockNext);
    }).toThrow(AppError);
  });

  it('includes all validation errors in message', () => {
    mockReq.body = {};
    try {
      validateBody(schema)(mockReq as Request, mockRes as Response, mockNext);
    } catch (e: any) {
      expect(e.message).toContain('"name"');
      expect(e.message).toContain('"age"');
    }
  });
});

describe('validateQuery', () => {
  const schema = Joi.object({
    month: Joi.string().pattern(/^\d{4}-\d{2}$/).required(),
  });

  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: jest.MockedFunction<NextFunction>;

  beforeEach(() => {
    mockReq = { query: {} };
    mockRes = {};
    mockNext = jest.fn();
  });

  it('calls next with valid query', () => {
    mockReq.query = { month: '2026-07' };
    validateQuery(schema)(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalled();
  });

  it('throws VALIDATION_ERROR for invalid query', () => {
    mockReq.query = { month: 'invalid' };
    expect(() => {
      validateQuery(schema)(mockReq as Request, mockRes as Response, mockNext);
    }).toThrow(AppError);
  });

  it('throws VALIDATION_ERROR when required query param is missing', () => {
    mockReq.query = {};
    expect(() => {
      validateQuery(schema)(mockReq as Request, mockRes as Response, mockNext);
    }).toThrow(AppError);
  });

  it('strips unknown query params', () => {
    mockReq.query = { month: '2026-07', extra: 'bad' } as any;
    validateQuery(schema)(mockReq as Request, mockRes as Response, mockNext);
    expect(mockReq.query).toEqual({ month: '2026-07' });
  });
});
