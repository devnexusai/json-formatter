import { describe, expect, it } from 'vitest';
import { repair, safeRepair, stripComments, stripTrailingCommas } from '../src/index.js';

describe('repair', () => {
  it('quotes unquoted keys and converts single quotes', () => {
    expect(repair("{name: 'Ada'}")).toBe('{"name":"Ada"}');
  });

  it('removes trailing commas', () => {
    expect(repair('[1, 2, 3,]')).toBe('[1,2,3]');
    expect(repair('{"a":1,}')).toBe('{"a":1}');
  });

  it('normalizes python/js literals', () => {
    expect(repair('{"a": True, "b": False, "c": None}')).toBe('{"a":true,"b":false,"c":null}');
  });

  it('auto-closes unterminated containers', () => {
    expect(repair('{"a": [1, 2')).toBe('{"a":[1,2]}');
  });

  it('strips comments during repair', () => {
    expect(repair('{ /* c */ "a": 1 // done\n }')).toBe('{"a":1}');
  });

  it('can pretty-print the repaired output', () => {
    expect(repair('{a:1}', { indent: 2 })).toBe('{\n  "a": 1\n}');
  });

  it('produces output parseable by native JSON', () => {
    const fixed = repair("{items: ['a' 'b',], ok: True}");
    expect(() => JSON.parse(fixed)).not.toThrow();
  });

  it('safeRepair returns a Result', () => {
    expect(safeRepair('{a:1}')).toEqual({ ok: true, value: '{"a":1}' });
  });
});

describe('stripComments', () => {
  it('removes line and block comments but not those inside strings', () => {
    expect(stripComments('{"url":"http://x"} // c')).toBe('{"url":"http://x"} ');
    expect(stripComments('{/* a */"k":"/* not a comment */"}')).toBe('{"k":"/* not a comment */"}');
  });
});

describe('stripTrailingCommas', () => {
  it('drops commas before } and ]', () => {
    expect(stripTrailingCommas('[1,2,]')).toBe('[1,2]');
    expect(stripTrailingCommas('{"a":1, }')).toBe('{"a":1 }');
  });
  it('keeps commas inside strings', () => {
    expect(stripTrailingCommas('{"a":"x, "}')).toBe('{"a":"x, "}');
  });
});
