import { describe, expect, it } from 'vitest';
import { parse, safeParse, JsonParseError } from '../src/index.js';

describe('parse', () => {
  it('parses valid JSON via the native fast path', () => {
    expect(parse('{"a":1,"b":[true,null,"x"]}')).toEqual({ a: 1, b: [true, null, 'x'] });
  });

  it('applies a reviver', () => {
    expect(parse('{"a":1}', { reviver: (_k, v) => (typeof v === 'number' ? v * 2 : v) })).toEqual({ a: 2 });
  });

  it('throws a positioned JsonParseError on invalid input', () => {
    try {
      parse('{"a": }');
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(JsonParseError);
      const err = e as JsonParseError;
      expect(err.line).toBe(1);
      expect(err.column).toBeGreaterThan(0);
      expect(typeof err.offset).toBe('number');
    }
  });

  it('preserves big integers with bigInt option', () => {
    const v = parse('{"n":900719925474099123456}', { bigInt: true }) as { n: bigint };
    expect(typeof v.n).toBe('bigint');
    expect(v.n).toBe(900719925474099123456n);
  });

  it('keeps safe integers as numbers even with bigInt option', () => {
    expect(parse('{"n":42}', { bigInt: true })).toEqual({ n: 42 });
  });

  it('tolerates comments when allowed', () => {
    expect(parse('{ /* x */ "a": 1 // trailing\n }', { allowComments: true })).toEqual({ a: 1 });
  });

  it('rejects comments by default with a helpful code (scanner-enriched error)', () => {
    const r = safeParse('{ /* x */ "a": 1 }');
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.code).toBe('COMMENT_NOT_ALLOWED');
      expect(r.error.suggestion).toMatch(/allowComments/);
    }
  });

  it('tolerates trailing commas when allowed', () => {
    expect(parse('[1,2,3,]', { allowTrailingCommas: true })).toEqual([1, 2, 3]);
    expect(parse('{"a":1,}', { allowTrailingCommas: true })).toEqual({ a: 1 });
  });

  it('honours duplicateKeys strategies', () => {
    expect(parse('{"a":1,"a":2}', { duplicateKeys: 'last' })).toEqual({ a: 2 });
    expect(parse('{"a":1,"a":2}', { duplicateKeys: 'first' })).toEqual({ a: 1 });
    expect(safeParse('{"a":1,"a":2}', { duplicateKeys: 'error' }).ok).toBe(false);
  });
});

describe('safeParse', () => {
  it('returns ok result on success', () => {
    const r = safeParse('[1,2,3]');
    expect(r).toEqual({ ok: true, value: [1, 2, 3] });
  });

  it('returns a serializable error on failure, never throwing', () => {
    const r = safeParse('not json');
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error).toHaveProperty('code');
      expect(r.error).toHaveProperty('line');
      expect(JSON.parse(JSON.stringify(r.error))).toHaveProperty('message');
    }
  });
});
