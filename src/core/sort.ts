/**
 * Deterministic key ordering: {@link sortKeys}.
 * @packageDocumentation
 */
import { isArray, isObject, safeAssign } from '../internal/is.js';
import type { JsonValue, SortOptions } from '../types.js';

/**
 * Return a copy of `value` with object keys sorted. Arrays keep their order;
 * only object key order changes. Recurses by default.
 *
 * @example
 * sortKeys({ b: 1, a: { d: 2, c: 3 } });
 * // { a: { c: 3, d: 2 }, b: 1 }
 */
export function sortKeys<T extends JsonValue>(value: T, options: SortOptions = {}): T {
  const deep = options.deep ?? true;
  const compare =
    options.compare ??
    ((a: string, b: string) => {
      const cmp = a < b ? -1 : a > b ? 1 : 0;
      return options.order === 'desc' ? -cmp : cmp;
    });

  const transform = (node: JsonValue): JsonValue => {
    if (isArray(node)) {
      return deep ? node.map(transform) : node.slice();
    }
    if (isObject(node)) {
      const out: Record<string, JsonValue> = {};
      for (const key of Object.keys(node).sort(compare)) {
        safeAssign(out, key, deep ? transform(node[key]!) : node[key]!);
      }
      return out;
    }
    return node;
  };

  return transform(value) as T;
}
