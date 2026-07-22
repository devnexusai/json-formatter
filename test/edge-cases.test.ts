import { describe, expect, it } from 'vitest';
import { format, minify, parse, safeParse, stats, validate } from '../src/index.js';

describe('edge cases: primitives & whitespace', () => {
  it('parses top-level primitives', () => {
    expect(parse('42')).toBe(42);
    expect(parse('true')).toBe(true);
    expect(parse('null')).toBeNull();
    expect(parse('"hi"')).toBe('hi');
    expect(parse('-0.5e3')).toBe(-500);
  });

  it('handles leading/trailing whitespace', () => {
    expect(parse('  \n\t {"a":1} \n')).toEqual({ a: 1 });
  });

  it('rejects empty and whitespace-only input', () => {
    expect(safeParse('').ok).toBe(false);
    expect(safeParse('   ').ok).toBe(false);
  });

  it('rejects trailing characters', () => {
    expect(safeParse('{"a":1}garbage').ok).toBe(false);
  });
});

describe('invalid JSON', () => {
  const cases = ['{', '[', '{"a"}', '{"a":}', '[1 2]', '{"a":1"b":2}', "'single'", '{a:1}', 'NaN', '01', '1.'];
  for (const c of cases) {
    it(`rejects ${JSON.stringify(c)}`, () => {
      expect(safeParse(c).ok).toBe(false);
    });
  }
});

describe('unicode', () => {
  it('round-trips emoji and multibyte text', () => {
    const v = { msg: 'héllo 世界 🚀', key: 'naïve' };
    expect(parse(minify(v))).toEqual(v);
  });

  it('decodes \\u escapes and surrogate pairs', () => {
    expect(parse('"\\u0041\\u00e9"')).toBe('Aé');
    expect(parse('"\\uD83D\\uDE80"')).toBe('🚀');
  });

  it('counts bytes vs characters for multibyte content', () => {
    const s = stats('"🚀"');
    expect(s.bytes).toBeGreaterThan(s.characters);
  });

  it('rejects invalid unicode escapes', () => {
    expect(safeParse('"\\uZZZZ"', { allowComments: true }).ok).toBe(false);
  });
});

describe('deep nesting', () => {
  it('handles deeply nested structures', () => {
    const depth = 500;
    const json = '['.repeat(depth) + '1' + ']'.repeat(depth);
    const parsed = parse(json);
    expect(format(parsed)).toBeTypeOf('string');
  });

  it('enforces maxDepth guard', () => {
    const json = '['.repeat(50) + '1' + ']'.repeat(50);
    expect(safeParse(json, { maxDepth: 10, bigInt: true }).ok).toBe(false);
  });
});

describe('security: prototype pollution', () => {
  it('does not pollute Object.prototype via __proto__ key', () => {
    parse('{"__proto__":{"polluted":true}}', { allowTrailingCommas: true });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('validate handles __proto__ keys safely', () => {
    const r = validate('{"__proto__":1,"constructor":2}');
    expect(r.valid).toBe(true);
  });
});
