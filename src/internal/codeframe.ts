/** Source position helpers and code-frame rendering. @internal */
import type { Position } from '../types.js';

/** Resolve a flat offset into a 1-based line/column position. */
export function locate(source: string, offset: number): Position {
  const clamped = Math.max(0, Math.min(offset, source.length));
  let line = 1;
  let lineStart = 0;
  for (let i = 0; i < clamped; i++) {
    if (source.charCodeAt(i) === 10 /* \n */) {
      line++;
      lineStart = i + 1;
    }
  }
  return { offset: clamped, line, column: clamped - lineStart + 1 };
}

/**
 * Render a code frame around `position`, e.g.
 * ```
 *   1 | { "a": 1
 *   2 |   "b": 2 }
 *     |   ^ expected ',' or '}'
 * ```
 */
export function codeFrame(source: string, position: Position, context = 2): string {
  const lines = source.split(/\r\n|\n|\r/);
  const target = position.line - 1;
  const from = Math.max(0, target - context);
  const to = Math.min(lines.length - 1, target + context);
  const gutterWidth = String(to + 1).length;
  const out: string[] = [];

  for (let i = from; i <= to; i++) {
    const num = String(i + 1).padStart(gutterWidth, ' ');
    out.push(`  ${num} | ${lines[i] ?? ''}`);
    if (i === target) {
      const pad = ' '.repeat(gutterWidth);
      const caret = ' '.repeat(Math.max(0, position.column - 1)) + '^';
      out.push(`  ${pad} | ${caret}`);
    }
  }
  return out.join('\n');
}
