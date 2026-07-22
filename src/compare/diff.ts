/**
 * Structural comparison: {@link diff}, {@link equals}, {@link detectCircular}.
 * @packageDocumentation
 */
import { isArray, isContainer, isObject } from '../internal/is.js';
import { escapePointer } from '../internal/scanner.js';
import type { DiffEntry, JsonValue } from '../types.js';

/** Deep structural equality (order-insensitive for object keys). */
export function equals(a: JsonValue, b: JsonValue): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b) return false;
  if (isArray(a) && isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!equals(a[i]!, b[i]!)) return false;
    return true;
  }
  if (isObject(a) && isObject(b)) {
    const ak = Object.keys(a);
    const bk = Object.keys(b);
    if (ak.length !== bk.length) return false;
    for (const k of ak) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
      if (!equals(a[k]!, b[k]!)) return false;
    }
    return true;
  }
  return false;
}

/**
 * Compute the structural differences turning `a` into `b`. Each entry carries a
 * JSON Pointer and the before/after values.
 *
 * @example
 * diff({ a: 1, b: 2 }, { a: 1, b: 3, c: 4 });
 * // [ { type:'change', pointer:'/b', before:2, after:3 },
 * //   { type:'add', pointer:'/c', after:4 } ]
 */
export function diff(a: JsonValue, b: JsonValue): DiffEntry[] {
  const out: DiffEntry[] = [];

  const compare = (left: JsonValue | undefined, right: JsonValue | undefined, pointer: string): void => {
    if (left === undefined && right !== undefined) {
      out.push({ type: 'add', pointer, after: right });
      return;
    }
    if (left !== undefined && right === undefined) {
      out.push({ type: 'remove', pointer, before: left });
      return;
    }
    if (left === undefined || right === undefined) return;

    const bothContainers = isContainer(left) && isContainer(right) && isArray(left) === isArray(right);
    if (!bothContainers) {
      if (!equals(left, right)) out.push({ type: 'change', pointer, before: left, after: right });
      return;
    }

    if (isArray(left) && isArray(right)) {
      const max = Math.max(left.length, right.length);
      for (let i = 0; i < max; i++) compare(left[i], right[i], `${pointer}/${i}`);
      return;
    }

    const lo = left as Record<string, JsonValue>;
    const ro = right as Record<string, JsonValue>;
    const keys = new Set([...Object.keys(lo), ...Object.keys(ro)]);
    for (const k of keys) compare(lo[k], ro[k], `${pointer}/${escapePointer(k)}`);
  };

  compare(a, b, '');
  return out;
}

/**
 * Detect a circular reference reachable from `value`. Returns the JSON Pointer
 * to the first cycle found, or `null` if the structure is acyclic.
 */
export function detectCircular(value: JsonValue): string | null {
  const seen = new WeakSet<object>();
  let found: string | null = null;

  const visit = (node: JsonValue, pointer: string): boolean => {
    if (!isContainer(node)) return false;
    if (seen.has(node as object)) {
      found = pointer;
      return true;
    }
    seen.add(node as object);
    if (isArray(node)) {
      for (let i = 0; i < node.length; i++) if (visit(node[i]!, `${pointer}/${i}`)) return true;
    } else {
      for (const k of Object.keys(node)) if (visit((node as Record<string, JsonValue>)[k]!, `${pointer}/${escapePointer(k)}`)) return true;
    }
    seen.delete(node as object);
    return false;
  };

  visit(value, '');
  return found;
}
