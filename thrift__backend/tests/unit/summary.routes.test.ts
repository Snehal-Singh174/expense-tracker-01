import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';

const JWT_SECRET = 'test-secret-key-that-is-at-least-32-characters-long';

jest.mock('../../src/config', () => ({
  config: {
    jwtSecret: 'test-secret-key-that-is-at-least-32-characters-long',
    nodeEnv: 'test',
    port: 4011,
    databaseUrl: 'postgresql://test:test@localhost:5432/test',
  },
}));

const mockExpenseFindAll = jest.fn();

jest.mock('../../src/models', () => ({
  Expense: {
    findAll: (...args: any[]) => mockExpenseFindAll(...args),
  },
  VALID_CATEGORIES: ['Food', 'Transport', 'Utilities', 'Entertainment', 'Health', 'Other'],
  User: { findByPk: jest.fn() },
}));

import summaryRouter from '../../src/routes/summary';
import { errorHandler } from '../../src/middleware/errorHandler';

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/expenses', summaryRouter);
  app.use(errorHandler);
  return app;
}

function makeToken(userId = 'user-1') {
  return jwt.sign(
    { userId, email: 'test@test.com', name: 'Test' },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

describe('GET /api/expenses/summary', () => {
  const app = buildApp();
  const token = makeToken();

  beforeEach(() => jest.clearAllMocks());

  it('returns 401 without auth', async () => {
    const res = await request(app).get('/api/expenses/summary?month=2026-07');
    expect(res.status).toBe(401);
  });

  it('returns 422 without month param', async () => {
    const res = await request(app)
      .get('/api/expenses/summary')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(422);
  });

  it('returns 422 for invalid month format', async () => {
    const res = await request(app)
      .get('/api/expenses/summary?month=july')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(422);
  });

  it('returns summary with category breakdown', async () => {
    mockExpenseFindAll.mockResolvedValue([
      { category: 'Food', total: '100.00' },
      { category: 'Transport', total: '50.00' },
    ]);

    const res = await request(app)
      .get('/api/expenses/summary?month=2026-07')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.month).toBe('2026-07');
    expect(res.body.totalSpent).toBe(150);
    expect(res.body.categories).toHaveLength(2);
    expect(res.body.categories[0].category).toBe('Food');
    expect(res.body.categories[0].amount).toBe(100);
    expect(res.body.categories[0].percentage).toBeCloseTo(66.67, 1);
    expect(res.body.categories[1].percentage).toBeCloseTo(33.33, 1);
  });

  it('returns zero when no expenses exist', async () => {
    mockExpenseFindAll.mockResolvedValue([]);

    const res = await request(app)
      .get('/api/expenses/summary?month=2025-01')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.totalSpent).toBe(0);
    expect(res.body.categories).toEqual([]);
  });

  it('sorts categories by amount descending', async () => {
    mockExpenseFindAll.mockResolvedValue([
      { category: 'Transport', total: '30.00' },
      { category: 'Food', total: '70.00' },
    ]);

    const res = await request(app)
      .get('/api/expenses/summary?month=2026-07')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.categories[0].category).toBe('Food');
    expect(res.body.categories[1].category).toBe('Transport');
  });

  it('handles single category with 100% percentage', async () => {
    mockExpenseFindAll.mockResolvedValue([
      { category: 'Food', total: '200.00' },
    ]);

    const res = await request(app)
      .get('/api/expenses/summary?month=2026-07')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.categories[0].percentage).toBe(100);
  });
});

describe('GET /api/expenses/export', () => {
  const app = buildApp();
  const token = makeToken();

  beforeEach(() => jest.clearAllMocks());

  it('returns 401 without auth', async () => {
    const res = await request(app).get('/api/expenses/export?month=2026-07');
    expect(res.status).toBe(401);
  });

  it('returns 422 without month param', async () => {
    const res = await request(app)
      .get('/api/expenses/export')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(422);
  });

  it('returns CSV file with correct headers', async () => {
    mockExpenseFindAll.mockResolvedValue([
      { date: '2026-07-15', description: 'Groceries', category: 'Food', amount: '45.00' },
    ]);

    const res = await request(app)
      .get('/api/expenses/export?month=2026-07')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-disposition']).toContain('expenses-2026-07.csv');
  });

  it('returns correct CSV content', async () => {
    mockExpenseFindAll.mockResolvedValue([
      { date: '2026-07-15', description: 'Groceries', category: 'Food', amount: '45.00' },
      { date: '2026-07-16', description: 'Bus fare', category: 'Transport', amount: '5.50' },
    ]);

    const res = await request(app)
      .get('/api/expenses/export?month=2026-07')
      .set('Authorization', `Bearer ${token}`);

    const lines = res.text.split('\n');
    expect(lines[0]).toBe('Date,Description,Category,Amount');
    expect(lines[1]).toBe('2026-07-15,"Groceries",Food,45.00');
    expect(lines[2]).toBe('2026-07-16,"Bus fare",Transport,5.50');
  });

  it('escapes double quotes in CSV descriptions', async () => {
    mockExpenseFindAll.mockResolvedValue([
      { date: '2026-07-15', description: 'A "special" item', category: 'Other', amount: '10.00' },
    ]);

    const res = await request(app)
      .get('/api/expenses/export?month=2026-07')
      .set('Authorization', `Bearer ${token}`);

    expect(res.text).toContain('"A ""special"" item"');
  });

  it('returns only header for empty month', async () => {
    mockExpenseFindAll.mockResolvedValue([]);

    const res = await request(app)
      .get('/api/expenses/export?month=2025-01')
      .set('Authorization', `Bearer ${token}`);

    expect(res.text).toBe('Date,Description,Category,Amount');
  });

  it('handles null description gracefully', async () => {
    mockExpenseFindAll.mockResolvedValue([
      { date: '2026-07-15', description: null, category: 'Other', amount: '10.00' },
    ]);

    const res = await request(app)
      .get('/api/expenses/export?month=2026-07')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.text).toContain('""');
  });
});
