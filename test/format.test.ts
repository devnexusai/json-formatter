import { describe, expect, it } from 'vitest';
import { beautify, format, minify, normalize, sortKeys } from '../src/index.js';

describe('format', () => {
  it('pretty-prints with 2-space indent by default', () => {
    expect(format({ a: 1, b: [2] })).toBe('{\n  "a": 1,\n  "b": [\n    2\n  ]\n}');
  });

  it('accepts a JSON string as input', () => {
    expect(format('{"a":1}')).toBe('{\n  "a": 1\n}');
  });

  it('supports custom numeric indent and tabs', () => {
    expect(format({ a: 1 }, { indent: 4 })).toBe('{\n    "a": 1\n}');
    expect(format({ a: 1 }, { indent: '\t' })).toBe('{\n\t"a": 1\n}');
  });

  it('supports CRLF line endings', () => {
    expect(format({ a: 1 }, { eol: '\r\n' })).toBe('{\r\n  "a": 1\r\n}');
  });

  it('sorts keys when requested', () => {
    expect(format({ b: 1, a: 2 }, { sortKeys: true })).toBe('{\n  "a": 2,\n  "b": 1\n}');
  });

  it('emits empty containers compactly', () => {
    expect(format({ a: {}, b: [] })).toBe('{\n  "a": {},\n  "b": []\n}');
  });

  it('drops undefined-valued keys like JSON.stringify', () => {
    expect(format({ a: 1, b: undefined as never })).toBe('{\n  "a": 1\n}');
  });

  it('emits null for non-finite numbers', () => {
    expect(minify({ a: NaN as never, b: Infinity as never })).toBe('{"a":null,"b":null}');
  });

  it('serializes bigint without quotes', () => {
    expect(minify({ n: 10n as never })).toBe('{"n":10}');
  });

  it('handles circular references per strategy', () => {
    const obj: Record<string, unknown> = { a: 1 };
    obj.self = obj;
    expect(() => format(obj as never)).toThrow(/circular/i);
    expect(minify(obj as never, { circular: 'marker' })).toContain('[Circular]');
    expect(minify(obj as never, { circular: 'null' })).toBe('{"a":1,"self":null}');
  });
});

describe('minify / beautify / normalize', () => {
  it('minify strips insignificant whitespace', () => {
    expect(minify('{ "a" : 1 , "b" : [ 2 , 3 ] }')).toBe('{"a":1,"b":[2,3]}');
  });

  it('beautify is a 2-space format', () => {
    expect(beautify('{"a":1}')).toBe('{\n  "a": 1\n}');
  });

  it('normalize round-trips to stable output', () => {
    expect(normalize('{"a":1}\n')).toBe('{\n  "a": 1\n}');
  });
});

describe('sortKeys', () => {
  it('sorts deeply by default', () => {
    expect(sortKeys({ b: 1, a: { d: 2, c: 3 } })).toEqual({ a: { c: 3, d: 2 }, b: 1 });
    expect(Object.keys(sortKeys({ b: 1, a: 2 }))).toEqual(['a', 'b']);
  });

  it('respects order and shallow options', () => {
    expect(Object.keys(sortKeys({ a: 1, b: 2 }, { order: 'desc' }))).toEqual(['b', 'a']);
    const shallow = sortKeys({ b: { z: 1, y: 2 }, a: 1 }, { deep: false });
    expect(Object.keys(shallow)).toEqual(['a', 'b']);
    expect(Object.keys((shallow as { b: object }).b)).toEqual(['z', 'y']);
  });

  it('preserves array order', () => {
    expect(sortKeys([{ b: 1, a: 2 }])).toEqual([{ a: 2, b: 1 }]);
  });
});
