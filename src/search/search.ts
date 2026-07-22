/**
 * Deep search: {@link search}, {@link findKeys}, {@link findValues}.
 * @packageDocumentation
 */
import { walk } from '../internal/walk.js';
import type { JsonValue, Path } from '../types.js';
import { toPointer } from './path.js';

/** A single search hit. */
export interface SearchHit {
  path: Path;
  pointer: string;
  key: string | number | null;
  value: JsonValue;
}

/** Query for {@link search}. */
export interface SearchQuery {
  /** Match object keys: exact string or regExp. */
  key?: string | RegExp;
  /** Match values: exact value, regExp (against strings), or predicate. */
  value?: JsonValue | RegExp | ((value: JsonValue) => boolean);
  /** Fully custom predicate over the whole node. */
  where?: (value: JsonValue, key: string | number | null, path: Path) => boolean;
  /** Stop after this many hits. */
  limit?: number;
}

function matchKey(query: string | RegExp, key: string | number | null): boolean {
  if (key === null) return false;
  const k = String(key);
  return typeof query === 'string' ? k === query : query.test(k);
}

function matchValue(query: SearchQuery['value'], value: JsonValue): boolean {
  if (typeof query === 'function') return (query as (v: JsonValue) => boolean)(value);
  if (query instanceof RegExp) return typeof value === 'string' && query.test(value);
  return Object.is(query, value);
}

/**
 * Walk a value and collect every node matching the query.
 * @example search(data, { key: /^id$/i }); // all `id` fields
 */
export function search(value: JsonValue, query: SearchQuery): SearchHit[] {
  const hits: SearchHit[] = [];
  const limit = query.limit ?? Infinity;
  walk(value, (node) => {
    if (hits.length >= limit) return false;
    let ok = true;
    if (query.key !== undefined) ok = ok && matchKey(query.key, node.key);
    if (ok && query.value !== undefined) ok = ok && matchValue(query.value, node.value);
    if (ok && query.where) ok = ok && query.where(node.value, node.key, node.path);
    if (ok && (query.key !== undefined || query.value !== undefined || query.where)) {
      hits.push({ path: node.path, pointer: toPointer(node.path), key: node.key, value: node.value });
    }
    return undefined;
  });
  return hits;
}

/** Find every occurrence of a key name; returns pointers to the matched values. */
export function findKeys(value: JsonValue, key: string | RegExp, limit?: number): SearchHit[] {
  return search(value, { key, limit });
}

/** Find every value matching a target/regExp/predicate. */
export function findValues(
  value: JsonValue,
  matcher: JsonValue | RegExp | ((value: JsonValue) => boolean),
  limit?: number,
): SearchHit[] {
  return search(value, { value: matcher, limit });
}
