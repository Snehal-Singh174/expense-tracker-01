import bcrypt from 'bcrypt';

// Mock config
jest.mock('../../src/config', () => ({
  config: {
    jwtSecret: 'test-secret-key-that-is-at-least-32-characters-long',
    nodeEnv: 'test',
    port: 4011,
    databaseUrl: 'postgresql://test:test@localhost:5432/test',
  },
}));

const mockUserFindOrCreate = jest.fn();
const mockExpenseFindOrCreate = jest.fn();

jest.mock('../../src/models', () => ({
  User: {
    findOrCreate: (...args: any[]) => mockUserFindOrCreate(...args),
  },
  Expense: {
    findOrCreate: (...args: any[]) => mockExpenseFindOrCreate(...args),
  },
}));

import { runSeed } from '../../src/seed';

describe('runSeed', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation();
    jest.spyOn(console, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates demo user with hashed password', async () => {
    mockUserFindOrCreate.mockResolvedValue([{ id: 'user-1' }, true]);
    mockExpenseFindOrCreate.mockResolvedValue([{}, true]);

    await runSeed();

    expect(mockUserFindOrCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { email: 'demo@thrift.app' },
        defaults: expect.objectContaining({
          email: 'demo@thrift.app',
          name: 'Demo User',
        }),
      })
    );

    // Verify password is hashed
    const callArg = mockUserFindOrCreate.mock.calls[0][0];
    const isHashed = await bcrypt.compare('password123', callArg.defaults.password_hash);
    expect(isHashed).toBe(true);
  });

  it('returns true on successful seed', async () => {
    mockUserFindOrCreate.mockResolvedValue([{ id: 'user-1' }, true]);
    mockExpenseFindOrCreate.mockResolvedValue([{}, true]);

    const result = await runSeed();
    expect(result).toBe(true);
  });

  it('returns false when user creation fails', async () => {
    mockUserFindOrCreate.mockRejectedValue(new Error('DB error'));

    const result = await runSeed();
    expect(result).toBe(false);
  });

  it('seeds sample expenses for demo user', async () => {
    mockUserFindOrCreate.mockResolvedValue([{ id: 'demo-user-id' }, true]);
    mockExpenseFindOrCreate.mockResolvedValue([{}, true]);

    await runSeed();

    // Should have at least 5 expense findOrCreate calls
    expect(mockExpenseFindOrCreate.mock.calls.length).toBeGreaterThanOrEqual(5);
  });

  it('does not crash when individual expense seed fails', async () => {
    mockUserFindOrCreate.mockResolvedValue([{ id: 'user-1' }, true]);
    mockExpenseFindOrCreate
      .mockResolvedValueOnce([{}, true])
      .mockRejectedValueOnce(new Error('constraint error'))
      .mockResolvedValue([{}, true]);

    const result = await runSeed();
    // Should still succeed overall even if one expense fails
    expect(result).toBe(true);
  });

  it('logs when demo user already exists', async () => {
    mockUserFindOrCreate.mockResolvedValue([{ id: 'user-1' }, false]);
    mockExpenseFindOrCreate.mockResolvedValue([{}, false]);

    await runSeed();

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('[SEED] Demo user already exists')
    );
  });

  it('uses findOrCreate for idempotent expense seeding', async () => {
    mockUserFindOrCreate.mockResolvedValue([{ id: 'user-1' }, true]);
    mockExpenseFindOrCreate.mockResolvedValue([{}, false]);

    await runSeed();

    // Verify findOrCreate is used (not create)
    for (const call of mockExpenseFindOrCreate.mock.calls) {
      expect(call[0]).toHaveProperty('where');
      expect(call[0]).toHaveProperty('defaults');
    }
  });
});
