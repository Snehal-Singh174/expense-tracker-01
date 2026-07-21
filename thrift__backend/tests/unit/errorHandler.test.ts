import { Request, Response, NextFunction } from 'express';
import { errorHandler } from '../../src/middleware/errorHandler';
import { AppError } from '../../src/utils/AppError';

describe('errorHandler', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;
  let statusFn: jest.Mock;
  let jsonFn: jest.Mock;

  beforeEach(() => {
    mockReq = { path: '/test', method: 'GET' };
    jsonFn = jest.fn();
    statusFn = jest.fn().mockReturnValue({ json: jsonFn });
    mockRes = { status: statusFn } as any;
    mockNext = jest.fn();
  });

  it('handles AppError with correct status and JSON', () => {
    const err = new AppError('Not found', 404, 'NOT_FOUND');
    errorHandler(err, mockReq as Request, mockRes as Response, mockNext);
    expect(statusFn).toHaveBeenCalledWith(404);
    expect(jsonFn).toHaveBeenCalledWith({
      error: 'Not found',
      code: 'NOT_FOUND',
      status: 404,
    });
  });

  it('handles SequelizeUniqueConstraintError with 409', () => {
    const err = new Error('Unique constraint') as any;
    err.name = 'SequelizeUniqueConstraintError';
    errorHandler(err, mockReq as Request, mockRes as Response, mockNext);
    expect(statusFn).toHaveBeenCalledWith(409);
    expect(jsonFn).toHaveBeenCalledWith({
      error: 'A record with this value already exists',
      code: 'CONFLICT',
      status: 409,
    });
  });

  it('handles SequelizeValidationError with 409', () => {
    const err = new Error('Validation') as any;
    err.name = 'SequelizeValidationError';
    errorHandler(err, mockReq as Request, mockRes as Response, mockNext);
    expect(statusFn).toHaveBeenCalledWith(409);
  });

  it('handles unknown errors with 500 and hides stack', () => {
    const err = new Error('Something broke');
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    errorHandler(err, mockReq as Request, mockRes as Response, mockNext);
    expect(statusFn).toHaveBeenCalledWith(500);
    expect(jsonFn).toHaveBeenCalledWith({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
      status: 500,
    });
    consoleSpy.mockRestore();
  });

  it('logs unexpected errors with path and method', () => {
    const err = new Error('Unexpected');
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    errorHandler(err, mockReq as Request, mockRes as Response, mockNext);
    expect(consoleSpy).toHaveBeenCalledWith('[ERROR]', expect.objectContaining({
      message: 'Unexpected',
      path: '/test',
      method: 'GET',
    }));
    consoleSpy.mockRestore();
  });

  it('includes stack in development mode', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';
    const err = new Error('Dev error');
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    errorHandler(err, mockReq as Request, mockRes as Response, mockNext);
    const loggedObj = consoleSpy.mock.calls[0][1] as any;
    expect(loggedObj.stack).toBeDefined();
    consoleSpy.mockRestore();
    process.env.NODE_ENV = originalEnv;
  });

  it('hides stack in production mode', () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const err = new Error('Prod error');
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    errorHandler(err, mockReq as Request, mockRes as Response, mockNext);
    const loggedObj = consoleSpy.mock.calls[0][1] as any;
    expect(loggedObj.stack).toBeUndefined();
    consoleSpy.mockRestore();
    process.env.NODE_ENV = originalEnv;
  });
});
