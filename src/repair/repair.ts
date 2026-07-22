/**
 * Best-effort repair of malformed / "almost-JSON" input, plus the text
 * utilities {@link stripComments} and {@link stripTrailingCommas}.
 * @packageDocumentation
 */
import { format } from '../core/format.js';
import { safeAssign } from '../internal/is.js';
import type { FormatOptions, JsonValue, Result } from '../types.js';

/** Options for {@link repair}. */
export interface RepairOptions {
  /** Indentation for the repaired output. Default `0` (compact). */
  indent?: FormatOptions['indent'];
  /** Line ending. Default `'\n'`. */
  eol?: FormatOptions['eol'];
}

const WS = new Set([' ', '\t', '\n', '\r']);
const DELIM = new Set([',', '}', ']', ':', undefined as unknown as string]);

/**
 * Tolerant reader that accepts single quotes, unquoted keys, comments, trailing
 * commas, missing commas, Python/JS literals (`True`/`None`/`NaN`), and
 * auto-closes unterminated containers. Always yields a JS value.
 */
class RepairReader {
  private pos = 0;
  constructor(private readonly src: string) {}

  read(): JsonValue {
    this.skip();
    if (this.pos >= this.src.length) return null;
    return this.value();
  }

  private skip(): void {
    while (this.pos < this.src.length) {
      const c = this.src[this.pos];
      if (c && WS.has(c)) {
        this.pos++;
        continue;
      }
      if (c === '/' && this.src[this.pos + 1] === '/') {
        this.pos += 2;
        while (this.pos < this.src.length && this.src[this.pos] !== '\n') this.pos++;
        continue;
      }
      if (c === '/' && this.src[this.pos + 1] === '*') {
        this.pos += 2;
        while (this.pos < this.src.length && !(this.src[this.pos] === '*' && this.src[this.pos + 1] === '/')) this.pos++;
        this.pos += 2;
        continue;
      }
      break;
    }
  }

  private value(): JsonValue {
    this.skip();
    const c = this.src[this.pos];
    if (c === '{') return this.object();
    if (c === '[') return this.array();
    if (c === '"' || c === "'" || c === '`') return this.string(c);
    if (c === '-' || (c && c >= '0' && c <= '9')) {
      const n = this.tryNumber();
      if (n !== undefined) return n;
    }
    return this.literalOrBareword();
  }

  private object(): JsonValue {
    const obj: Record<string, JsonValue> = {};
    this.pos++; // {
    for (;;) {
      this.skip();
      const c = this.src[this.pos];
      if (c === undefined || c === '}') {
        this.pos++;
        break;
      }
      if (c === ',') {
        this.pos++;
        continue;
      }
      const key = c === '"' || c === "'" || c === '`' ? (this.string(c) as string) : this.bareKey();
      this.skip();
      if (this.src[this.pos] === ':') this.pos++;
      this.skip();
      const next = this.src[this.pos];
      const val = next === undefined || next === ',' || next === '}' ? null : this.value();
      safeAssign(obj, key, val);
      this.skip();
      if (this.src[this.pos] === ',') this.pos++;
    }
    return obj;
  }

  private array(): JsonValue {
    const arr: JsonValue[] = [];
    this.pos++; // [
    for (;;) {
      this.skip();
      const c = this.src[this.pos];
      if (c === undefined || c === ']') {
        this.pos++;
        break;
      }
      if (c === ',') {
        this.pos++;
        continue;
      }
      arr.push(this.value());
      this.skip();
      if (this.src[this.pos] === ',') this.pos++;
    }
    return arr;
  }

  private string(quote: string): JsonValue {
    this.pos++; // opening quote
    let out = '';
    while (this.pos < this.src.length) {
      const c = this.src[this.pos];
      if (c === '\\') {
        const esc = this.src[this.pos + 1];
        if (esc === 'u') {
          const hex = this.src.slice(this.pos + 2, this.pos + 6);
          if (/^[0-9a-fA-F]{4}$/.test(hex)) {
            out += String.fromCharCode(parseInt(hex, 16));
            this.pos += 6;
            continue;
          }
        }
        const map: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', '/': '/', '\\': '\\', '"': '"', "'": "'", '`': '`' };
        out += map[esc as string] ?? esc ?? '';
        this.pos += 2;
        continue;
      }
      if (c === quote) {
        this.pos++;
        return out;
      }
      out += c;
      this.pos++;
    }
    return out; // unterminated: return what we have
  }

  private bareKey(): string {
    let out = '';
    while (this.pos < this.src.length) {
      const c = this.src[this.pos]!;
      if (c === ':' || WS.has(c) || c === '}' || c === ',') break;
      out += c;
      this.pos++;
    }
    return out.trim();
  }

  private tryNumber(): JsonValue | undefined {
    const start = this.pos;
    const m = /^-?(?:0|[1-9]\d*|\d+)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(this.src.slice(this.pos));
    if (!m || m[0] === '' || m[0] === '-') return undefined;
    const raw = m[0];
    // Ensure it is followed by a delimiter; otherwise it's a bareword.
    const after = this.src[start + raw.length];
    if (after !== undefined && !WS.has(after) && !DELIM.has(after)) return undefined;
    this.pos = start + raw.length;
    return Number(raw);
  }

  private literalOrBareword(): JsonValue {
    let word = '';
    while (this.pos < this.src.length) {
      const c = this.src[this.pos]!;
      if (WS.has(c) || DELIM.has(c)) break;
      word += c;
      this.pos++;
    }
    switch (word) {
      case 'true':
      case 'True':
        return true;
      case 'false':
      case 'False':
        return false;
      case 'null':
      case 'None':
      case 'undefined':
      case '':
        return null;
      case 'NaN':
      case 'Infinity':
      case '-Infinity':
        return null;
      default:
        return word; // treat any other bareword as a string
    }
  }
}

/**
 * Repair malformed JSON and return a valid JSON string. Handles single quotes,
 * unquoted keys, comments, trailing/missing commas, Python literals and
 * unterminated containers.
 *
 * @example
 * repair("{name: 'Ada', tags: ['x' 'y',], ok: True");
 * // '{"name":"Ada","tags":["x","y"],"ok":true}'
 */
export function repair(source: string, options: RepairOptions = {}): string {
  const value = new RepairReader(source).read();
  return format(value, { indent: options.indent ?? 0, eol: options.eol ?? '\n' });
}

/** {@link repair} in {@link Result} form (never throws). */
export function safeRepair(source: string, options: RepairOptions = {}): Result<string> {
  try {
    return { ok: true, value: repair(source, options) };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: { code: 'UNEXPECTED_TOKEN', message, offset: 0, line: 1, column: 1 } };
  }
}

/**
 * Remove line (`//`) and block comments from JSON text, preserving
 * everything else (including comment-like sequences inside strings).
 */
export function stripComments(source: string): string {
  let out = '';
  let i = 0;
  const n = source.length;
  while (i < n) {
    const c = source[i]!;
    if (c === '"') {
      out += c;
      i++;
      while (i < n) {
        const ch = source[i]!;
        out += ch;
        i++;
        if (ch === '\\') {
          if (i < n) {
            out += source[i]!;
            i++;
          }
        } else if (ch === '"') {
          break;
        }
      }
      continue;
    }
    if (c === '/' && source[i + 1] === '/') {
      i += 2;
      while (i < n && source[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

/** Remove commas that directly precede a `}` or `]` (string-aware). */
export function stripTrailingCommas(source: string): string {
  let out = '';
  let i = 0;
  const n = source.length;
  while (i < n) {
    const c = source[i]!;
    if (c === '"') {
      out += c;
      i++;
      while (i < n) {
        const ch = source[i]!;
        out += ch;
        i++;
        if (ch === '\\') {
          if (i < n) {
            out += source[i]!;
            i++;
          }
        } else if (ch === '"') {
          break;
        }
      }
      continue;
    }
    if (c === ',') {
      // look ahead past whitespace for a closer
      let j = i + 1;
      while (j < n && WS.has(source[j]!)) j++;
      if (source[j] === '}' || source[j] === ']') {
        i++; // drop the comma
        continue;
      }
    }
    out += c;
    i++;
  }
  return out;
}
