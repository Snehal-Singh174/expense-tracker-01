import { toCamelCase } from '../../src/utils/camelCase';

describe('toCamelCase', () => {
  it('returns null for null input', () => {
    expect(toCamelCase(null)).toBeNull();
  });

  it('returns undefined for undefined input', () => {
    expect(toCamelCase(undefined)).toBeUndefined();
  });

  it('returns primitives unchanged', () => {
    expect(toCamelCase(42)).toBe(42);
    expect(toCamelCase('hello')).toBe('hello');
    expect(toCamelCase(true)).toBe(true);
  });

  it('converts snake_case keys to camelCase', () => {
    const input = { first_name: 'John', last_name: 'Doe', user_id: 1 };
    const result = toCamelCase(input);
    expect(result).toEqual({ firstName: 'John', lastName: 'Doe', userId: 1 });
  });

  it('handles nested objects', () => {
    const input = { user_info: { first_name: 'Jane', created_at: 'now' } };
    const result = toCamelCase(input);
    expect(result).toEqual({ userInfo: { firstName: 'Jane', createdAt: 'now' } });
  });

  it('handles arrays of objects', () => {
    const input = [{ user_id: 1 }, { user_id: 2 }];
    const result = toCamelCase(input);
    expect(result).toEqual([{ userId: 1 }, { userId: 2 }]);
  });

  it('converts Date instances to ISO strings', () => {
    const date = new Date('2026-07-21T10:00:00.000Z');
    const result = toCamelCase(date);
    expect(result).toBe('2026-07-21T10:00:00.000Z');
  });

  it('handles objects with Date values', () => {
    const date = new Date('2026-01-15T08:00:00.000Z');
    const input = { created_at: date };
    const result = toCamelCase(input);
    expect(result).toEqual({ createdAt: '2026-01-15T08:00:00.000Z' });
  });

  it('handles empty objects', () => {
    expect(toCamelCase({})).toEqual({});
  });

  it('handles empty arrays', () => {
    expect(toCamelCase([])).toEqual([]);
  });

  it('handles keys already in camelCase', () => {
    const input = { firstName: 'John' };
    expect(toCamelCase(input)).toEqual({ firstName: 'John' });
  });

  it('handles deeply nested arrays and objects', () => {
    const input = { outer_key: [{ inner_key: { deep_key: 'value' } }] };
    const result = toCamelCase(input);
    expect(result).toEqual({ outerKey: [{ innerKey: { deepKey: 'value' } }] });
  });
});
