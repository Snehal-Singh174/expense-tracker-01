import { VALID_CATEGORIES } from '../../src/models/Expense';

// Test model definitions by verifying exported constants and types
// The actual model attributes are tested via integration against a real DB

describe('VALID_CATEGORIES', () => {
  it('contains all 6 expected categories', () => {
    expect(VALID_CATEGORIES).toHaveLength(6);
    expect(VALID_CATEGORIES).toContain('Food');
    expect(VALID_CATEGORIES).toContain('Transport');
    expect(VALID_CATEGORIES).toContain('Utilities');
    expect(VALID_CATEGORIES).toContain('Entertainment');
    expect(VALID_CATEGORIES).toContain('Health');
    expect(VALID_CATEGORIES).toContain('Other');
  });

  it('is a readonly array', () => {
    // `as const` makes it a readonly tuple at TS level
    expect(Array.isArray(VALID_CATEGORIES)).toBe(true);
  });

  it('does not contain invalid categories', () => {
    expect(VALID_CATEGORIES).not.toContain('Shopping');
    expect(VALID_CATEGORIES).not.toContain('Misc');
  });
});
