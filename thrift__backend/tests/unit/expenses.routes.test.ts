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
const mockExpenseFindOne = jest.fn();
const mockExpenseCreate = jest.fn();

jest.mock('../../src/models', () => ({
  Expense: {
    findAll: (...args: any[]) => mockExpenseFindAll(...args),
    findOne: (...args: any[]) => mockExpenseFindOne(...args),
    create: (...args: any[]) => mockExpenseCreate(...args),
  },
  VALID_CATEGORIES: ['Food', 'Transport', 'Utilities', 'Entertainment', 'Health', 'Other'],
  User: { findByPk: jest.fn() },
}));

import expensesRouter from '../../src/routes/expenses';
import { errorHandler } from '../../src/middleware/errorHandler';

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/expenses', expensesRouter);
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

describe('GET /api/expenses', () => {
  const app = buildApp();
  const token = makeToken();

  beforeEach(() => jest.clearAllMocks());

  it('returns 401 without auth', async () => {
    const res = await request(app).get('/api/expenses?month=2026-07');
    expect(res.status).toBe(401);
  });

  it('returns 422 without month query param', async () => {
    const res = await request(app)
      .get('/api/expenses')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(422);
  });

  it('returns 422 for invalid month format', async () => {
    const res = await request(app)
      .get('/api/expenses?month=July2026')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(422);
  });

  it('returns expenses for a valid month', async () => {
    const mockExpense = {
      get: () => ({
        id: 'exp-1',
        user_id: 'user-1',
        amount: '45.00',
        date: '2026-07-20',
        description: 'Groceries',
        category: 'Food',
        created_at: new Date('2026-07-20'),
        updated_at: new Date('2026-07-20'),
      }),
    };
    mockExpenseFindAll.mockResolvedValue([mockExpense]);

    const res = await request(app)
      .get('/api/expenses?month=2026-07')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.expenses).toHaveLength(1);
    expect(res.body.expenses[0].userId).toBe('user-1');
    expect(res.body.expenses[0].createdAt).toBeDefined();
    // Verify no snake_case keys leak
    expect(res.body.expenses[0]).not.toHaveProperty('user_id');
    expect(res.body.expenses[0]).not.toHaveProperty('created_at');
  });

  it('returns empty array when no expenses for month', async () => {
    mockExpenseFindAll.mockResolvedValue([]);

    const res = await request(app)
      .get('/api/expenses?month=2025-01')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.expenses).toEqual([]);
  });

  it('scopes query to the authenticated user', async () => {
    mockExpenseFindAll.mockResolvedValue([]);

    await request(app)
      .get('/api/expenses?month=2026-07')
      .set('Authorization', `Bearer ${token}`);

    expect(mockExpenseFindAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          user_id: 'user-1',
        }),
      })
    );
  });
});

describe('POST /api/expenses', () => {
  const app = buildApp();
  const token = makeToken();

  beforeEach(() => jest.clearAllMocks());

  it('returns 201 with created expense', async () => {
    mockExpenseCreate.mockResolvedValue({
      get: () => ({
        id: 'exp-new',
        user_id: 'user-1',
        amount: '25.50',
        date: '2026-07-15',
        description: 'Lunch',
        category: 'Food',
        created_at: new Date(),
        updated_at: new Date(),
      }),
    });

    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 25.50, date: '2026-07-15', description: 'Lunch', category: 'Food' });

    expect(res.status).toBe(201);
    expect(res.body.expense.description).toBe('Lunch');
    expect(res.body.expense.category).toBe('Food');
  });

  it('returns 422 for missing amount', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-07-15', description: 'X', category: 'Food' });
    expect(res.status).toBe(422);
  });

  it('returns 422 for negative amount', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: -5, date: '2026-07-15', description: 'X', category: 'Food' });
    expect(res.status).toBe(422);
  });

  it('returns 422 for zero amount', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 0, date: '2026-07-15', description: 'X', category: 'Food' });
    expect(res.status).toBe(422);
  });

  it('returns 422 for invalid category', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 10, date: '2026-07-15', description: 'X', category: 'Shopping' });
    expect(res.status).toBe(422);
  });

  it('returns 422 for empty description', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 10, date: '2026-07-15', description: '', category: 'Food' });
    expect(res.status).toBe(422);
  });

  it('returns 422 for invalid date format', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 10, date: 'not-a-date', description: 'X', category: 'Food' });
    expect(res.status).toBe(422);
  });

  it('returns 401 without auth', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .send({ amount: 10, date: '2026-07-15', description: 'X', category: 'Food' });
    expect(res.status).toBe(401);
  });

  it('assigns the expense to the authenticated user', async () => {
    mockExpenseCreate.mockResolvedValue({
      get: () => ({ id: 'e1', user_id: 'user-1', amount: '10', date: '2026-07-15', description: 'X', category: 'Food', created_at: new Date(), updated_at: new Date() }),
    });

    await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 10, date: '2026-07-15', description: 'X', category: 'Food' });

    expect(mockExpenseCreate).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: 'user-1' })
    );
  });
});

describe('PUT /api/expenses/:id', () => {
  const app = buildApp();
  const token = makeToken();

  beforeEach(() => jest.clearAllMocks());

  it('returns 404 when expense not found', async () => {
    mockExpenseFindOne.mockResolvedValue(null);

    const res = await request(app)
      .put('/api/expenses/nonexistent-id')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 50 });

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NOT_FOUND');
  });

  it('returns updated expense on success', async () => {
    const mockExpense = {
      update: jest.fn().mockResolvedValue(undefined),
      get: () => ({
        id: 'exp-1',
        user_id: 'user-1',
        amount: '50.00',
        date: '2026-07-15',
        description: 'Updated',
        category: 'Food',
        created_at: new Date(),
        updated_at: new Date(),
      }),
    };
    mockExpenseFindOne.mockResolvedValue(mockExpense);

    const res = await request(app)
      .put('/api/expenses/exp-1')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 50 });

    expect(res.status).toBe(200);
    expect(res.body.expense.amount).toBe('50.00');
    expect(mockExpense.update).toHaveBeenCalled();
  });

  it('returns 422 when no fields provided', async () => {
    const res = await request(app)
      .put('/api/expenses/exp-1')
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(res.status).toBe(422);
  });

  it('returns 422 for invalid category', async () => {
    const res = await request(app)
      .put('/api/expenses/exp-1')
      .set('Authorization', `Bearer ${token}`)
      .send({ category: 'Invalid' });

    expect(res.status).toBe(422);
  });

  it('scopes lookup to authenticated user (IDOR prevention)', async () => {
    mockExpenseFindOne.mockResolvedValue(null);

    await request(app)
      .put('/api/expenses/other-user-expense')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 100 });

    expect(mockExpenseFindOne).toHaveBeenCalledWith({
      where: { id: 'other-user-expense', user_id: 'user-1' },
    });
  });
});

describe('DELETE /api/expenses/:id', () => {
  const app = buildApp();
  const token = makeToken();

  beforeEach(() => jest.clearAllMocks());

  it('returns 204 on successful delete', async () => {
    const mockExpense = { destroy: jest.fn().mockResolvedValue(undefined) };
    mockExpenseFindOne.mockResolvedValue(mockExpense);

    const res = await request(app)
      .delete('/api/expenses/exp-1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(204);
    expect(mockExpense.destroy).toHaveBeenCalled();
  });

  it('returns 404 when expense not found', async () => {
    mockExpenseFindOne.mockResolvedValue(null);

    const res = await request(app)
      .delete('/api/expenses/nonexistent')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it('returns 401 without auth', async () => {
    const res = await request(app).delete('/api/expenses/exp-1');
    expect(res.status).toBe(401);
  });

  it('scopes lookup to authenticated user (IDOR prevention)', async () => {
    mockExpenseFindOne.mockResolvedValue(null);

    await request(app)
      .delete('/api/expenses/other-exp')
      .set('Authorization', `Bearer ${token}`);

    expect(mockExpenseFindOne).toHaveBeenCalledWith({
      where: { id: 'other-exp', user_id: 'user-1' },
    });
  });
});
