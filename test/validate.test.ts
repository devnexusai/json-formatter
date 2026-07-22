import { describe, expect, it } from 'vitest';
import { isValid, validate } from '../src/index.js';
import type { JsonIssue } from '../src/index.js';

describe('validate', () => {
  it('reports a valid document', () => {
    const r = validate('{"a":1}');
    expect(r.valid).toBe(true);
    expect(r.errors).toHaveLength(0);
  });

  it('reports duplicate keys with all positions', () => {
    const r = validate('{"a":1,"b":2,"a":3}');
    expect(r.duplicateKeys).toHaveLength(1);
    expect(r.duplicateKeys[0]!.key).toBe('a');
    expect(r.duplicateKeys[0]!.positions).toHaveLength(2);
    expect(r.duplicateKeys[0]!.pointer).toBe('/a');
  });

  it('treats duplicate keys as errors when configured', () => {
    const r = validate('{"a":1,"a":2}', { duplicateKeys: 'error' });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.code === 'DUPLICATE_KEY')).toBe(true);
  });

  it('collects multiple syntax errors via recovery', () => {
    const r = validate('[1, , 2, @]');
    expect(r.valid).toBe(false);
    expect(r.errors.length).toBeGreaterThanOrEqual(1);
    expect(r.errors[0]!.offset).toBeLessThanOrEqual(r.errors[r.errors.length - 1]!.offset);
  });

  it('runs custom rules (schema hook)', () => {
    const noNumbers = (value: unknown): JsonIssue | void => {
      if (typeof value === 'number') {
        return { kind: 'rule', code: 'RULE_VIOLATION', message: 'numbers banned', offset: 0, line: 1, column: 1 };
      }
    };
    const r = validate('{"a":1,"b":"ok"}', { rules: [noNumbers] });
    expect(r.valid).toBe(false);
    expect(r.errors.some((e) => e.kind === 'rule')).toBe(true);
  });

  it('bails after first error when asked', () => {
    const r = validate('[@, #, $]', { bail: true });
    expect(r.errors).toHaveLength(1);
  });
});

describe('isValid', () => {
  it('is true for valid, false for invalid', () => {
    expect(isValid('{"a":1}')).toBe(true);
    expect(isValid('{"a":}')).toBe(false);
  });
});
