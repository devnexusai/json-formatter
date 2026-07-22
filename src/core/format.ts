/**
 * Formatting: {@link format}, {@link minify}, {@link beautify}, {@link normalize}.
 * @packageDocumentation
 */
import { JsonFormatterError } from '../errors.js';
import { isArray, isObject } from '../internal/is.js';
import type { Eol, FormatOptions, Indent, JsonValue } from '../types.js';
import { parse } from './parse.js';

function resolveIndent(indent: Indent | undefined): string {
  if (indent === undefined) return '  ';
  if (typeof indent === 'number') return ' '.repeat(Math.max(0, indent));
  return indent;
}

/** Accept either a JSON string (parsed first) or an already-parsed value. */
function toValue(input: string | JsonValue, options: FormatOptions): JsonValue {
  if (typeof input === 'string') return parse<JsonValue>(input, options.parse);
  return input;
}

function serializeString(str: string): string {
  // JSON.stringify handles escaping and control characters correctly and fast.
  return JSON.stringify(str);
}

function serializeScalar(value: JsonValue): string {
  if (value === null) return 'null';
  const t = typeof value;
  if (t === 'string') return serializeString(value as string);
  if (t === 'number') {
    // JSON has no NaN/Infinity; emit null to match JSON.stringify semantics.
    return Number.isFinite(value as number) ? String(value) : 'null';
  }
  if (t === 'boolean') return value ? 'true' : 'false';
  if (t === 'bigint') return (value as bigint).toString();
  return 'null';
}

interface SerializeCtx {
  indentUnit: string;
  eol: Eol;
  sortKeys: boolean;
  circular: NonNullable<FormatOptions['circular']>;
  seen: WeakSet<object>;
}

function serialize(value: JsonValue, depth: number, ctx: SerializeCtx): string {
  if (isArray(value) || isObject(value)) {
    if (ctx.seen.has(value as object)) {
      if (ctx.circular === 'throw') {
        throw new JsonFormatterError('CIRCULAR_REFERENCE', 'Converting circular structure to JSON');
      }
      return ctx.circular === 'marker' ? '"[Circular]"' : 'null';
    }
    ctx.seen.add(value as object);
    const result = isArray(value)
      ? serializeArray(value, depth, ctx)
      : serializeObject(value as Record<string, JsonValue>, depth, ctx);
    ctx.seen.delete(value as object);
    return result;
  }
  return serializeScalar(value);
}

function pad(ctx: SerializeCtx, depth: number): string {
  return ctx.indentUnit ? ctx.eol + ctx.indentUnit.repeat(depth) : '';
}

function serializeArray(arr: JsonValue[], depth: number, ctx: SerializeCtx): string {
  if (arr.length === 0) return '[]';
  const inner = pad(ctx, depth + 1);
  const items = arr.map((item) => serialize(item ?? null, depth + 1, ctx));
  return `[${inner}${items.join(`,${inner}`)}${pad(ctx, depth)}]`;
}

function serializeObject(obj: Record<string, JsonValue>, depth: number, ctx: SerializeCtx): string {
  let keys = Object.keys(obj);
  // Drop keys whose value is `undefined`, matching JSON.stringify.
  keys = keys.filter((k) => obj[k] !== undefined);
  if (ctx.sortKeys) keys = keys.sort();
  if (keys.length === 0) return '{}';
  const colon = ctx.indentUnit ? ': ' : ':';
  const inner = pad(ctx, depth + 1);
  const members = keys.map((k) => `${serializeString(k)}${colon}${serialize(obj[k] as JsonValue, depth + 1, ctx)}`);
  return `{${inner}${members.join(`,${inner}`)}${pad(ctx, depth)}}`;
}

function stringify(value: JsonValue, options: FormatOptions, indentUnit: string): string {
  const ctx: SerializeCtx = {
    indentUnit,
    eol: options.eol ?? '\n',
    sortKeys: options.sortKeys ?? false,
    circular: options.circular ?? 'throw',
    seen: new WeakSet<object>(),
  };
  return serialize(value ?? null, 0, ctx);
}

/**
 * Pretty-print JSON. Accepts a JSON string or an already-parsed value.
 * Supports configurable indentation, line endings, key sorting, BigInt output
 * and circular-reference handling.
 *
 * @example
 * format('{"b":1,"a":2}', { indent: 4, sortKeys: true });
 */
export function format(input: string | JsonValue, options: FormatOptions = {}): string {
  const value = toValue(input, options);
  return stringify(value, options, resolveIndent(options.indent));
}

/**
 * Produce the most compact valid JSON (no insignificant whitespace).
 * @example minify('{ "a": 1 }'); // '{"a":1}'
 */
export function minify(input: string | JsonValue, options: Omit<FormatOptions, 'indent' | 'eol'> = {}): string {
  const value = toValue(input, options);
  return stringify(value, { ...options, indent: 0, eol: '\n' }, '');
}

/**
 * Beautify with sensible defaults (2-space indent). Alias of {@link format}.
 * @example beautify('{"a":1}');
 */
export function beautify(input: string | JsonValue, options: FormatOptions = {}): string {
  return format(input, { indent: 2, ...options });
}

/** Options for {@link normalize}. */
export interface NormalizeOptions extends FormatOptions {
  /** Target line ending. Default `'\n'`. */
  eol?: Eol;
}

/**
 * Re-emit a document with normalized whitespace and line endings while
 * preserving key order. Useful for stable diffs and snapshots.
 */
export function normalize(input: string | JsonValue, options: NormalizeOptions = {}): string {
  return format(input, { indent: 2, eol: '\n', ...options });
}
