import express from 'express';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

// Mock config before importing routes
jest.mock('../../src/config', () => ({
  config: {
    jwtSecret: 'test-secret-key-that-is-at-least-32-characters-long',
    nodeEnv: 'test',
    port: 4011,
    databaseUrl: 'postgresql://test:test@localhost:5432/test',
  },
}));

// Mock User model
const mockUser = {
  id: 'user-uuid-1',
  email: 'test@example.com',
  password_hash: '',
  name: 'Test User',
  created_at: new Date('2026-01-01'),
  updated_at: new Date('2026-01-01'),
};

const mockUserCreate = jest.fn();
const mockUserFindOne = jest.fn();
const mockUserFindByPk = jest.fn();
const mockUserScope = jest.fn();

jest.mock('../../src/models', () => ({
  User: {
    findOne: (...args: any[]) => mockUserFindOne(...args),
    findByPk: (...args: any[]) => mockUserFindByPk(...args),
    create: (...args: any[]) => mockUserCreate(...args),
    scope: (...args: any[]) => mockUserScope(...args),
  },
}));

import authRouter from '../../src/routes/auth';
import { errorHandler } from '../../src/middleware/errorHandler';

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRouter);
  app.use(errorHandler);
  return app;
}

describe('POST /api/auth/register', () => {
  const app = buildApp();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 201 with token and user on success', async () => {
    mockUserFindOne.mockResolvedValue(null);
    mockUserCreate.mockResolvedValue({ ...mockUser });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'new@test.com', password: 'password123', name: 'New User' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe('test@example.com');
    expect(res.body.user).not.toHaveProperty('password');
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.user).not.toHaveProperty('password_hash');
  });

  it('returns 409 when email already exists', async () => {
    mockUserFindOne.mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'existing@test.com', password: 'password123', name: 'User' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EMAIL_EXISTS');
  });

  it('returns 422 for missing email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ password: 'password123', name: 'User' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('returns 422 for invalid email format', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'not-an-email', password: 'password123', name: 'User' });

    expect(res.status).toBe(422);
  });

  it('returns 422 for short password (< 8 chars)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'a@b.com', password: 'short', name: 'User' });

    expect(res.status).toBe(422);
  });

  it('returns 422 for empty name', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'a@b.com', password: 'password123', name: '' });

    expect(res.status).toBe(422);
  });

  it('returns 422 when all fields are missing', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({});

    expect(res.status).toBe(422);
  });

  it('hashes the password before storing', async () => {
    mockUserFindOne.mockResolvedValue(null);
    mockUserCreate.mockResolvedValue({ ...mockUser });

    await request(app)
      .post('/api/auth/register')
      .send({ email: 'new@test.com', password: 'password123', name: 'New User' });

    expect(mockUserCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'new@test.com',
        name: 'New User',
      })
    );
    const createArg = mockUserCreate.mock.calls[0][0];
    expect(createArg.password_hash).not.toBe('password123');
    const isHash = await bcrypt.compare('password123', createArg.password_hash);
    expect(isHash).toBe(true);
  });
});

describe('POST /api/auth/login', () => {
  const app = buildApp();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 200 with token on valid credentials', async () => {
    const hash = await bcrypt.hash('password123', 10);
    mockUserScope.mockReturnValue({
      findOne: jest.fn().mockResolvedValue({ ...mockUser, password_hash: hash }),
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('test@example.com');
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.user).not.toHaveProperty('password_hash');
  });

  it('returns 401 for non-existent email', async () => {
    mockUserScope.mockReturnValue({
      findOne: jest.fn().mockResolvedValue(null),
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'notexist@test.com', password: 'password123' });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('returns 401 for wrong password', async () => {
    const hash = await bcrypt.hash('correct-password', 10);
    mockUserScope.mockReturnValue({
      findOne: jest.fn().mockResolvedValue({ ...mockUser, password_hash: hash }),
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('returns 422 for missing email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ password: 'password123' });

    expect(res.status).toBe(422);
  });

  it('returns 422 for missing password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com' });

    expect(res.status).toBe(422);
  });

  it('does not reveal whether email exists on failure', async () => {
    mockUserScope.mockReturnValue({
      findOne: jest.fn().mockResolvedValue(null),
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'notexist@test.com', password: 'password123' });

    // Same message whether email exists or password is wrong
    expect(res.body.error).toBe('Invalid email or password');
  });
});

describe('GET /api/auth/me', () => {
  const app = buildApp();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 with invalid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid-token');
    expect(res.status).toBe(401);
  });

  it('returns user info with valid token', async () => {
    mockUserFindByPk.mockResolvedValue({ ...mockUser });

    const token = jwt.sign(
      { userId: 'user-uuid-1', email: 'test@example.com', name: 'Test User' },
      'test-secret-key-that-is-at-least-32-characters-long',
      { expiresIn: '7d' }
    );

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe('user-uuid-1');
    expect(res.body.user.email).toBe('test@example.com');
    expect(res.body.user).not.toHaveProperty('password_hash');
  });

  it('returns 401 when user no longer exists', async () => {
    mockUserFindByPk.mockResolvedValue(null);

    const token = jwt.sign(
      { userId: 'deleted-user', email: 'gone@test.com', name: 'Gone' },
      'test-secret-key-that-is-at-least-32-characters-long',
      { expiresIn: '7d' }
    );

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/logout', () => {
  const app = buildApp();

  it('returns 200 with valid token', async () => {
    const token = jwt.sign(
      { userId: 'user-1', email: 'test@test.com', name: 'User' },
      'test-secret-key-that-is-at-least-32-characters-long',
      { expiresIn: '7d' }
    );

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Logged out successfully');
  });

  it('returns 401 without token', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(401);
  });
});
