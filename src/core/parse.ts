/**
 * Parsing: {@link parse} (throws a rich error) and {@link safeParse} (never throws).
 * @packageDocumentation
 */
import { JsonParseError } from '../errors.js';
import { codeFrame, locate } from '../internal/codeframe.js';
import { scan } from '../internal/scanner.js';
import type { JsonValue, ParseOptions, Result } from '../types.js';

function needsScanner(opt: ParseOptions): boolean {
  return Boolean(
    opt.bigInt || opt.allowComments || opt.allowTrailingCommas || (opt.duplicateKeys && opt.duplicateKeys !== 'last'),
  );
}

/** Convert a native `JSON.parse` SyntaxError into a positioned {@link JsonParseError}. */
function fromNative(source: string, err: unknown): JsonParseError {
  const message = err instanceof Error ? err.message : String(err);
  // V8/JSC embed "... at position N" (and sometimes line/column) in the message.
  const posMatch = /position (\d+)/i.exec(message);
  const offset = posMatch ? Number(posMatch[1]) : 0;
  const position = locate(source, offset);
  return new JsonParseError({
    code: 'UNEXPECTED_TOKEN',
    message: message.replace(/\s*in JSON at position \d+.*$/i, '').replace(/\s*at position \d+.*$/i, ''),
    offset: position.offset,
    line: position.line,
    column: position.column,
    codeFrame: source ? codeFrame(source, position) : undefined,
  });
}

/**
 * Parse a JSON string into a value, throwing a {@link JsonParseError} with exact
 * position information and a rendered code frame on failure.
 *
 * Uses the native `JSON.parse` fast path unless tolerant options
 * (`bigInt`, `allowComments`, `allowTrailingCommas`, non-default `duplicateKeys`)
 * require the built-in scanner.
 *
 * @example
 * parse('{"a":1}');            // { a: 1 }
 * parse('[1,2,]', { allowTrailingCommas: true }); // [1, 2]
 */
export function parse<T = JsonValue>(source: string, options: ParseOptions = {}): T {
  if (typeof source !== 'string') {
    throw new JsonParseError({
      code: 'UNEXPECTED_TOKEN',
      message: `Expected a string to parse but received ${typeof source}`,
      offset: 0,
      line: 1,
      column: 1,
    });
  }

  if (!needsScanner(options)) {
    try {
      return JSON.parse(source, options.reviver) as T;
    } catch (err) {
      // Native failed: re-run the scanner to produce a richer, positioned error
      // (exact code, code frame, suggestion). Fall back to the native message
      // only if the scanner somehow disagrees and finds no issue.
      const { issues } = scan(source, { collectAll: true });
      if (issues.length > 0) throw new JsonParseError(issues[0]!);
      throw fromNative(source, err);
    }
  }

  const { value, issues } = scan(source, { ...options, collectAll: false });
  if (issues.length > 0) {
    const first = issues[0]!;
    throw new JsonParseError(first);
  }
  const result = value as T;
  return options.reviver ? (applyReviver(result, options.reviver) as T) : result;
}

/**
 * Parse without throwing. Returns a discriminated {@link Result}: on success
 * `{ ok: true, value }`, on failure `{ ok: false, error }` where `error` is a
 * serializable issue.
 *
 * @example
 * const r = safeParse('oops');
 * if (r.ok) use(r.value); else showError(r.error);
 */
export function safeParse<T = JsonValue>(source: string, options: ParseOptions = {}): Result<T> {
  try {
    return { ok: true, value: parse<T>(source, options) };
  } catch (err) {
    if (err instanceof JsonParseError) return { ok: false, error: err.toJSON() };
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: { code: 'UNEXPECTED_TOKEN', message, offset: 0, line: 1, column: 1 },
    };
  }
}

/** Apply a reviver to a value produced by the scanner (native parity). */
function applyReviver(value: unknown, reviver: (key: string, value: unknown) => unknown): unknown {
  const walk = (holder: Record<string, unknown>, key: string): unknown => {
    const val = holder[key];
    if (val && typeof val === 'object') {
      if (Array.isArray(val)) {
        for (let i = 0; i < val.length; i++) {
          const res = walk(val as unknown as Record<string, unknown>, String(i));
          if (res === undefined) delete (val as unknown[])[i];
          else (val as unknown[])[i] = res;
        }
      } else {
        for (const k of Object.keys(val)) {
          const res = walk(val as Record<string, unknown>, k);
          if (res === undefined) delete (val as Record<string, unknown>)[k];
          else (val as Record<string, unknown>)[k] = res;
        }
      }
    }
    return reviver.call(holder, key, val);
  };
  return walk({ '': value }, '');
}
