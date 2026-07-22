/** Shared recursive value walker used by stats, search, sort and diff. @internal */
import type { JsonValue, Path } from '../types.js';
import { isArray, isObject } from './is.js';

export interface WalkNode {
  value: JsonValue;
  path: Path;
  key: string | number | null;
  depth: number;
  parent: JsonValue | null;
}

/**
 * Depth-first pre-order walk. The visitor may return `false` to skip descending
 * into the current node's children.
 */
export function walk(root: JsonValue, visit: (node: WalkNode) => boolean | void): void {
  const stack: WalkNode[] = [{ value: root, path: [], key: null, depth: 0, parent: null }];
  while (stack.length > 0) {
    const node = stack.pop() as WalkNode;
    const descend = visit(node);
    if (descend === false) continue;
    const { value, path, depth } = node;
    if (isArray(value)) {
      // Push in reverse so children are visited in natural order.
      for (let i = value.length - 1; i >= 0; i--) {
        stack.push({ value: value[i]!, path: [...path, i], key: i, depth: depth + 1, parent: value });
      }
    } else if (isObject(value)) {
      const keys = Object.keys(value);
      for (let i = keys.length - 1; i >= 0; i--) {
        const k = keys[i]!;
        stack.push({ value: value[k]!, path: [...path, k], key: k, depth: depth + 1, parent: value });
      }
    }
  }
}
