import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authMiddleware, generateToken, AuthRequest } from '../../src/middleware/auth';
import { AppError } from '../../src/utils/AppError';

// Mock config
jest.mock('../../src/config', () => ({
  config: {
    jwtSecret: 'test-secret-key-that-is-at-least-32-characters-long',
    nodeEnv: 'test',
    port: 4011,
    databaseUrl: 'postgresql://test:test@localhost:5432/test',
  },
}));

// Mock User model
jest.mock('../../src/models', () => ({
  User: {
    findByPk: jest.fn(),
  },
}));

describe('authMiddleware', () => {
  let mockReq: Partial<AuthRequest>;
  let mockRes: Partial<Response>;
  let mockNext: jest.MockedFunction<NextFunction>;

  beforeEach(() => {
    mockReq = { headers: {} };
    mockRes = {};
    mockNext = jest.fn();
  });

  it('throws UNAUTHORIZED when no Authorization header', () => {
    expect(() => {
      authMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);
    }).toThrow(AppError);
    try {
      authMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);
    } catch (e: any) {
      expect(e.status).toBe(401);
      expect(e.code).toBe('UNAUTHORIZED');
    }
  });

  it('throws UNAUTHORIZED when header does not start with Bearer', () => {
    mockReq.headers = { authorization: 'Basic abc123' };
    expect(() => {
      authMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);
    }).toThrow(AppError);
  });

  it('throws UNAUTHORIZED when Bearer token is empty', () => {
    mockReq.headers = { authorization: 'Bearer ' };
    expect(() => {
      authMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);
    }).toThrow(AppError);
  });

  it('throws INVALID_TOKEN for malformed JWT', () => {
    mockReq.headers = { authorization: 'Bearer not-a-valid-jwt' };
    expect(() => {
      authMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);
    }).toThrow(AppError);
    try {
      authMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);
    } catch (e: any) {
      expect(e.code).toBe('INVALID_TOKEN');
    }
  });

  it('throws TOKEN_EXPIRED for expired tokens', () => {
    const token = jwt.sign(
      { userId: 'id1', email: 'a@b.com', name: 'Test' },
      'test-secret-key-that-is-at-least-32-characters-long',
      { expiresIn: '-1s' }
    );
    mockReq.headers = { authorization: `Bearer ${token}` };
    expect(() => {
      authMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);
    }).toThrow(AppError);
    try {
      authMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);
    } catch (e: any) {
      expect(e.code).toBe('TOKEN_EXPIRED');
    }
  });

  it('throws INVALID_TOKEN for token signed with wrong secret', () => {
    const token = jwt.sign(
      { userId: 'id1', email: 'a@b.com', name: 'Test' },
      'wrong-secret-key-wrong-secret-key',
      { expiresIn: '7d' }
    );
    mockReq.headers = { authorization: `Bearer ${token}` };
    expect(() => {
      authMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);
    }).toThrow(AppError);
  });

  it('throws INVALID_TOKEN when token has no userId', () => {
    const token = jwt.sign(
      { email: 'a@b.com', name: 'Test' },
      'test-secret-key-that-is-at-least-32-characters-long',
      { expiresIn: '7d' }
    );
    mockReq.headers = { authorization: `Bearer ${token}` };
    expect(() => {
      authMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);
    }).toThrow(AppError);
    try {
      authMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);
    } catch (e: any) {
      expect(e.code).toBe('INVALID_TOKEN');
    }
  });

  it('sets req.user and calls next for valid token', () => {
    const token = jwt.sign(
      { userId: 'user-123', email: 'test@example.com', name: 'Test User' },
      'test-secret-key-that-is-at-least-32-characters-long',
      { expiresIn: '7d' }
    );
    mockReq.headers = { authorization: `Bearer ${token}` };
    authMiddleware(mockReq as AuthRequest, mockRes as Response, mockNext);
    expect(mockNext).toHaveBeenCalled();
    expect(mockReq.user).toEqual({
      id: 'user-123',
      email: 'test@example.com',
      name: 'Test User',
    });
  });
});

describe('generateToken', () => {
  it('generates a valid JWT token', () => {
    const user = { id: 'u1', email: 'test@test.com', name: 'User' };
    const token = generateToken(user);
    const decoded = jwt.verify(token, 'test-secret-key-that-is-at-least-32-characters-long') as any;
    expect(decoded.userId).toBe('u1');
    expect(decoded.email).toBe('test@test.com');
    expect(decoded.name).toBe('User');
  });

  it('token has an expiration', () => {
    const user = { id: 'u1', email: 'test@test.com', name: 'User' };
    const token = generateToken(user);
    const decoded = jwt.verify(token, 'test-secret-key-that-is-at-least-32-characters-long') as any;
    expect(decoded.exp).toBeDefined();
    expect(decoded.exp).toBeGreaterThan(Date.now() / 1000);
  });
});
