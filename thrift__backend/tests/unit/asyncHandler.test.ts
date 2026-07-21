import { Request, Response, NextFunction } from 'express';
import { asyncHandler } from '../../src/utils/asyncHandler';

describe('asyncHandler', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: jest.MockedFunction<NextFunction>;

  beforeEach(() => {
    mockReq = {};
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    mockNext = jest.fn();
  });

  it('calls the wrapped function with req, res, next', async () => {
    const fn = jest.fn().mockResolvedValue(undefined);
    const handler = asyncHandler(fn);
    await handler(mockReq as Request, mockRes as Response, mockNext);
    expect(fn).toHaveBeenCalledWith(mockReq, mockRes, mockNext);
  });

  it('calls next with error when the wrapped function rejects', async () => {
    const error = new Error('async failure');
    const fn = jest.fn().mockRejectedValue(error);
    const handler = asyncHandler(fn);
    await handler(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalledWith(error);
  });

  it('calls next with error when the wrapped function throws', async () => {
    const error = new Error('sync throw');
    const fn = jest.fn().mockImplementation(async () => {
      throw error;
    });
    const handler = asyncHandler(fn);
    await handler(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalledWith(error);
  });

  it('does not call next when function resolves successfully', async () => {
    const fn = jest.fn().mockResolvedValue(undefined);
    const handler = asyncHandler(fn);
    await handler(mockReq as Request, mockRes as Response, mockNext);
    expect(mockNext).not.toHaveBeenCalled();
  });
});
