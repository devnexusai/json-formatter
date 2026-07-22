/**
 * Path utilities: JSON Pointer (RFC 6901) + dot-path get/set/has.
 * @packageDocumentation
 */
import { isArray, isContainer, isObject, safeAssign } from '../internal/is.js';
import type { JsonValue, Path } from '../types.js';

/** Parse a JSON Pointer (`/a/0/b`) into a path array. */
export function parsePointer(pointer: string): Path {
  if (pointer === '' || pointer === '#') return [];
  const raw = pointer.startsWith('#') ? pointer.slice(1) : pointer;
  if (!raw.startsWith('/')) throw new Error(`Invalid JSON Pointer: ${JSON.stringify(pointer)}`);
  return raw
    .slice(1)
    .split('/')
    .map((seg) => {
      const key = seg.replace(/~1/g, '/').replace(/~0/g, '~');
      return /^\d+$/.test(key) ? Number(key) : key;
    });
}

/** Build a JSON Pointer string from a path array. */
export function toPointer(path: Path): string {
  if (path.length === 0) return '';
  return '/' + path.map((p) => String(p).replace(/~/g, '~0').replace(/\//g, '~1')).join('/');
}

/** Accept a Path array, a JSON Pointer (`/a/0`), or a dot path (`a.0.b`). */
function normalize(path: Path | string): Path {
  if (Array.isArray(path)) return path;
  if (path === '') return [];
  if (path.startsWith('/') || path.startsWith('#')) return parsePointer(path);
  return path.split('.').map((seg) => (/^\d+$/.test(seg) ? Number(seg) : seg));
}

/**
 * Read the value at a path. Returns `undefined` if any segment is missing.
 * @example getPath({ a: [{ b: 1 }] }, 'a.0.b'); // 1
 */
export function getPath(value: JsonValue, path: Path | string): JsonValue | undefined {
  const segs = normalize(path);
  let current: JsonValue | undefined = value;
  for (const seg of segs) {
    if (!isContainer(current)) return undefined;
    if (isArray(current)) {
      const idx = typeof seg === 'number' ? seg : Number(seg);
      current = Number.isInteger(idx) ? current[idx] : undefined;
    } else {
      current = (current as Record<string, JsonValue>)[String(seg)];
    }
    if (current === undefined) return undefined;
  }
  return current;
}

/** True if a value exists at `path`. */
export function hasPath(value: JsonValue, path: Path | string): boolean {
  return getPath(value, path) !== undefined;
}

/**
 * Immutably set the value at `path`, creating intermediate containers as needed.
 * Returns a new structure; the original is not mutated.
 * @example setPath({ a: 1 }, 'b.c', 2); // { a: 1, b: { c: 2 } }
 */
export function setPath<T extends JsonValue>(value: T, path: Path | string, next: JsonValue): T {
  const segs = normalize(path);
  if (segs.length === 0) return next as T;

  const cloneShallow = (node: JsonValue | undefined, keyIsIndex: boolean): JsonValue => {
    if (isArray(node)) return node.slice();
    if (isObject(node)) return { ...node };
    return keyIsIndex ? [] : {};
  };

  const recurse = (node: JsonValue | undefined, depth: number): JsonValue => {
    const seg = segs[depth]!;
    const keyIsIndex = typeof seg === 'number';
    const copy = cloneShallow(node, keyIsIndex);
    const child = isContainer(copy)
      ? isArray(copy)
        ? copy[seg as number]
        : (copy as Record<string, JsonValue>)[String(seg)]
      : undefined;
    const newChild = depth === segs.length - 1 ? next : recurse(child, depth + 1);
    if (isArray(copy)) copy[seg as number] = newChild;
    else safeAssign(copy as Record<string, JsonValue>, String(seg), newChild);
    return copy;
  };

  return recurse(value, 0) as T;
}
