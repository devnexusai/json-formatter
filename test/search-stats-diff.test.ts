import { describe, expect, it } from 'vitest';
import {
  detectCircular,
  diff,
  equals,
  findKeys,
  findValues,
  getPath,
  hasPath,
  parsePointer,
  search,
  setPath,
  sizeOf,
  stats,
  toPointer,
} from '../src/index.js';

const doc = { user: { id: 7, name: 'Ada', roles: ['admin', 'dev'] }, active: true };

describe('path utilities', () => {
  it('reads via dot path and JSON pointer', () => {
    expect(getPath(doc, 'user.roles.1')).toBe('dev');
    expect(getPath(doc, '/user/id')).toBe(7);
    expect(getPath(doc, 'user.missing')).toBeUndefined();
  });

  it('hasPath reflects presence', () => {
    expect(hasPath(doc, 'user.name')).toBe(true);
    expect(hasPath(doc, 'user.age')).toBe(false);
  });

  it('setPath is immutable and creates intermediates', () => {
    const next = setPath(doc, 'user.age', 36);
    expect(getPath(next, 'user.age')).toBe(36);
    expect(hasPath(doc, 'user.age')).toBe(false); // original untouched
    expect(getPath(setPath({}, 'a.b.c', 1), 'a.b.c')).toBe(1);
  });

  it('pointer round-trips with escaping', () => {
    expect(toPointer(['a/b', 'c~d', 0])).toBe('/a~1b/c~0d/0');
    expect(parsePointer('/a~1b/c~0d/0')).toEqual(['a/b', 'c~d', 0]);
  });
});

describe('search', () => {
  it('finds keys by regExp', () => {
    const hits = findKeys(doc, /id/);
    expect(hits).toHaveLength(1);
    expect(hits[0]!.pointer).toBe('/user/id');
  });

  it('finds values by predicate and exact match', () => {
    expect(findValues(doc, 'admin')).toHaveLength(1);
    expect(findValues(doc, (v) => typeof v === 'boolean')).toHaveLength(1);
  });

  it('supports combined query with limit', () => {
    const hits = search({ a: 1, b: 1, c: 1 }, { value: 1, limit: 2 });
    expect(hits).toHaveLength(2);
  });
});

describe('stats & sizeOf', () => {
  it('computes metrics', () => {
    const s = stats(doc);
    expect(s.depth).toBeGreaterThanOrEqual(2);
    expect(s.types.string).toBe(3); // Ada, admin, dev
    expect(s.types.boolean).toBe(1);
    expect(s.uniqueKeys).toBe(5); // user,id,name,roles,active
    expect(s.bytes).toBeGreaterThan(0);
  });

  it('sizeOf humanizes', () => {
    expect(sizeOf('{"a":1}').bytes).toBe(7);
    expect(sizeOf('a'.repeat(2048)).pretty).toMatch(/KB/);
  });
});

describe('diff & equals', () => {
  it('detects add / remove / change', () => {
    const d = diff({ a: 1, b: 2 }, { a: 1, b: 3, c: 4 });
    expect(d).toContainEqual({ type: 'change', pointer: '/b', before: 2, after: 3 });
    expect(d).toContainEqual({ type: 'add', pointer: '/c', after: 4 });
  });

  it('diffs nested arrays', () => {
    const d = diff({ x: [1, 2] }, { x: [1, 9] });
    expect(d).toEqual([{ type: 'change', pointer: '/x/1', before: 2, after: 9 }]);
  });

  it('equals is deep and key-order insensitive', () => {
    expect(equals({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
    expect(equals([1, 2], [1, 3])).toBe(false);
  });
});

describe('detectCircular', () => {
  it('returns a pointer for cycles and null otherwise', () => {
    expect(detectCircular(doc)).toBeNull();
    const o: Record<string, unknown> = { a: {} };
    (o.a as Record<string, unknown>).back = o;
    expect(detectCircular(o as never)).toBe('/a/back');
  });
});
