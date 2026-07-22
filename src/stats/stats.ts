/**
 * Metrics: {@link stats} and {@link sizeOf}.
 * @packageDocumentation
 */
import { format } from '../core/format.js';
import { parse } from '../core/parse.js';
import { isArray, isObject, typeOf } from '../internal/is.js';
import { walk } from '../internal/walk.js';
import type { JsonStats, JsonValue, TypeCounts } from '../types.js';

/** Byte length of a string in UTF-8. */
function utf8Bytes(str: string): number {
  // TextEncoder is available in Node 12+, browsers, Deno, workers.
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str).length;
  return Buffer.byteLength(str, 'utf8');
}

function toValue(input: string | JsonValue): JsonValue {
  return typeof input === 'string' ? parse<JsonValue>(input) : input;
}

/**
 * Compute document metrics: node count, max depth, per-type counts, total and
 * unique key counts, and size. Accepts a JSON string or a parsed value.
 *
 * @example stats('{"a":[1,2],"b":{"c":3}}');
 */
export function stats(input: string | JsonValue): JsonStats {
  const value = toValue(input);
  const source = typeof input === 'string' ? input : format(value, { indent: 0 });

  const types: TypeCounts = { object: 0, array: 0, string: 0, number: 0, boolean: 0, null: 0 };
  const uniqueKeys = new Set<string>();
  let nodes = 0;
  let depth = 0;
  let keys = 0;

  walk(value, (node) => {
    nodes++;
    if (node.depth > depth) depth = node.depth;
    types[typeOf(node.value)]++;
    if (isObject(node.value)) {
      const k = Object.keys(node.value);
      keys += k.length;
      for (const key of k) uniqueKeys.add(key);
    } else if (!isArray(node.value)) {
      // scalar leaf, nothing extra
    }
    return undefined;
  });

  return {
    nodes,
    depth,
    types,
    keys,
    uniqueKeys: uniqueKeys.size,
    bytes: utf8Bytes(source),
    characters: source.length,
  };
}

/** Result of {@link sizeOf}. */
export interface SizeInfo {
  bytes: number;
  characters: number;
  /** Human-readable size, e.g. `"1.4 KB"`. */
  pretty: string;
}

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

function humanize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), UNITS.length - 1);
  const val = bytes / Math.pow(1024, exp);
  return `${exp === 0 ? val : val.toFixed(1)} ${UNITS[exp]}`;
}

/**
 * Report the byte/character size of a JSON string, or of `format(value)` when a
 * parsed value is given.
 * @example sizeOf('{"a":1}'); // { bytes: 7, characters: 7, pretty: '7 B' }
 */
export function sizeOf(input: string | JsonValue): SizeInfo {
  const source = typeof input === 'string' ? input : format(input, { indent: 0 });
  const bytes = utf8Bytes(source);
  return { bytes, characters: source.length, pretty: humanize(bytes) };
}
