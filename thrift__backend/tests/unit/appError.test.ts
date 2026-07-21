import { AppError } from '../../src/utils/AppError';

describe('AppError', () => {
  it('creates an error with message, status, and code', () => {
    const err = new AppError('Not found', 404, 'NOT_FOUND');
    expect(err.message).toBe('Not found');
    expect(err.status).toBe(404);
    expect(err.code).toBe('NOT_FOUND');
  });

  it('is an instance of Error', () => {
    const err = new AppError('Oops', 500, 'INTERNAL');
    expect(err).toBeInstanceOf(Error);
  });

  it('is an instance of AppError', () => {
    const err = new AppError('Bad', 400, 'BAD_REQUEST');
    expect(err).toBeInstanceOf(AppError);
  });

  it('has a stack trace', () => {
    const err = new AppError('Test', 422, 'VALIDATION');
    expect(err.stack).toBeDefined();
    expect(err.stack).toContain('Test');
  });

  it('handles various HTTP status codes', () => {
    const cases = [
      { msg: 'Unauthorized', status: 401, code: 'UNAUTHORIZED' },
      { msg: 'Forbidden', status: 403, code: 'FORBIDDEN' },
      { msg: 'Conflict', status: 409, code: 'CONFLICT' },
    ];
    cases.forEach(({ msg, status, code }) => {
      const err = new AppError(msg, status, code);
      expect(err.status).toBe(status);
      expect(err.code).toBe(code);
      expect(err.message).toBe(msg);
    });
  });
});
