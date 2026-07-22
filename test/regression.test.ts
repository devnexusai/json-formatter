import { describe, expect, it } from 'vitest';
import { format, minify, parse } from '../src/index.js';

/**
 * Regression suite: parity with native JSON for a battery of tricky inputs,
 * plus locked-in behaviour for previously-fixed edge cases.
 */
const roundTripCases: string[] = [
  '{}',
  '[]',
  '{"a":null}',
  '[null,null]',
  '{"": "empty key"}',
  '{"nested":{"deep":{"deeper":[1,[2,[3]]]}}}',
  '{"unicode":"\\u0000\\u001f"}',
  '{"escapes":"line1\\nline2\\ttab\\"quote\\\\slash"}',
  '{"numbers":[0,-0,1e10,1E-10,1.5,-3.14,123456789012345]}',
  '{"bool":[true,false]}',
  '"just a string"',
  '12345',
];

describe('regression: native JSON parity', () => {
  for (const input of roundTripCases) {
    it(`matches JSON.parse for ${JSON.stringify(input).slice(0, 40)}`, () => {
      expect(parse(input)).toEqual(JSON.parse(input));
    });
    it(`minify matches JSON.stringify for ${JSON.stringify(input).slice(0, 40)}`, () => {
      // Pass the JSON source string so the string-input path is exercised too.
      expect(minify(input)).toBe(JSON.stringify(JSON.parse(input)));
    });
  }

  it('format is idempotent', () => {
    const once = format('{"b":1,"a":[2,3]}');
    expect(format(once)).toBe(once);
  });

  it('minify(format(x)) === minify(x)', () => {
    const x = '{"a":[1,2,{"b":3}],"c":"d"}';
    expect(minify(format(x))).toBe(minify(x));
  });

  it('preserves key insertion order by default', () => {
    expect(Object.keys(parse('{"z":1,"a":2,"m":3}') as object)).toEqual(['z', 'a', 'm']);
  });
});
