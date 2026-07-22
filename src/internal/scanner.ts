/**
 * Hand-written, position-tracking JSON scanner and recursive-descent parser.
 *
 * This single module powers {@link parse}, {@link validate} and (via tolerant
 * options) the repair engine. It supports optional comments, trailing commas,
 * BigInt integers, duplicate-key tracking, a depth guard, and multi-error
 * recovery for the validation path.
 * @internal
 */
import { JsonParseError } from '../errors.js';
import type {
  DuplicateKey,
  DuplicateKeyStrategy,
  JsonErrorCode,
  JsonIssue,
  JsonValue,
  Position,
} from '../types.js';
import { codeFrame, locate } from './codeframe.js';
import { safeAssign } from './is.js';

export interface ScanOptions {
  bigInt: boolean;
  allowComments: boolean;
  allowTrailingCommas: boolean;
  duplicateKeys: DuplicateKeyStrategy;
  maxDepth: number;
  /** Collect issues and attempt recovery instead of throwing on the first error. */
  collectAll: boolean;
  /** Record every duplicate key with all of its positions. */
  trackDuplicates: boolean;
}

export interface ScanResult {
  value: JsonValue | undefined;
  issues: JsonIssue[];
  duplicateKeys: DuplicateKey[];
}

export const DEFAULT_SCAN: ScanOptions = {
  bigInt: false,
  allowComments: false,
  allowTrailingCommas: false,
  duplicateKeys: 'last',
  maxDepth: 10_000,
  collectAll: false,
  trackDuplicates: false,
};

const CHAR = {
  TAB: 9,
  LF: 10,
  CR: 13,
  SPACE: 32,
  QUOTE: 34,
  PLUS: 43,
  COMMA: 44,
  MINUS: 45,
  DOT: 46,
  SLASH: 47,
  ZERO: 48,
  NINE: 57,
  COLON: 58,
  E_UPPER: 69,
  LBRACKET: 91,
  BACKSLASH: 92,
  RBRACKET: 93,
  E_LOWER: 101,
  LBRACE: 123,
  RBRACE: 125,
  STAR: 42,
} as const;

/** Sentinel thrown to unwind to the nearest recovery point during collection. */
const RECOVER = Symbol('recover');

function suggestionFor(code: JsonErrorCode): string | undefined {
  switch (code) {
    case 'TRAILING_COMMA':
      return 'Remove the trailing comma, or parse with { allowTrailingCommas: true } / repair().';
    case 'COMMENT_NOT_ALLOWED':
      return 'Comments are not valid JSON. Parse with { allowComments: true } or use stripComments().';
    case 'UNTERMINATED_STRING':
      return 'Add the missing closing double-quote (").';
    case 'MISSING_COMMA':
      return 'Insert a comma (,) between values.';
    case 'MISSING_COLON':
      return 'Insert a colon (:) between the key and its value.';
    case 'INVALID_LITERAL':
      return 'Use lowercase true, false or null. Quote bare words as strings.';
    case 'DUPLICATE_KEY':
      return 'Rename or remove the duplicated key.';
    default:
      return undefined;
  }
}

class Parser {
  private pos = 0;
  private readonly len: number;
  readonly issues: JsonIssue[] = [];
  readonly duplicates: DuplicateKey[] = [];

  constructor(
    private readonly src: string,
    private readonly opt: ScanOptions,
  ) {
    this.len = src.length;
  }

  parse(): JsonValue | undefined {
    let value: JsonValue | undefined;
    try {
      this.skipTrivia();
      if (this.pos >= this.len) {
        this.raise('EMPTY_INPUT', 'Unexpected end of input: the document is empty', this.pos);
      }
      value = this.parseValue(1, '');
      this.skipTrivia();
      if (this.pos < this.len) {
        this.raise(
          'TRAILING_CHARACTERS',
          `Unexpected character ${JSON.stringify(this.src[this.pos])} after the JSON value`,
          this.pos,
        );
      }
    } catch (e) {
      // In strict mode `raise` throws a real error which must propagate;
      // in collect mode it throws RECOVER, which we swallow after recording.
      if (e !== RECOVER) throw e;
    }
    return value;
  }

  // ---- position + error helpers -------------------------------------------

  private buildError(code: JsonErrorCode, message: string, offset: number, pointer?: string): JsonParseError {
    const position: Position = locate(this.src, offset);
    return new JsonParseError({
      code,
      message,
      offset: position.offset,
      line: position.line,
      column: position.column,
      pointer,
      codeFrame: codeFrame(this.src, position),
      suggestion: suggestionFor(code),
    });
  }

  /** Record or throw an error depending on `collectAll`. */
  private raise(code: JsonErrorCode, message: string, offset: number, pointer?: string): never {
    const err = this.buildError(code, message, offset, pointer);
    if (!this.opt.collectAll) throw err;
    this.issues.push({ ...err.toJSON(), kind: 'syntax' });
    throw RECOVER;
  }

  /** Skip whitespace and, when permitted, comments. */
  private skipTrivia(): void {
    while (this.pos < this.len) {
      const c = this.src.charCodeAt(this.pos);
      if (c === CHAR.SPACE || c === CHAR.TAB || c === CHAR.LF || c === CHAR.CR) {
        this.pos++;
        continue;
      }
      if (c === CHAR.SLASH) {
        const next = this.src.charCodeAt(this.pos + 1);
        if (next === CHAR.SLASH || next === CHAR.STAR) {
          this.readComment();
          continue;
        }
      }
      break;
    }
  }

  private readComment(): void {
    const start = this.pos;
    const isLine = this.src.charCodeAt(this.pos + 1) === CHAR.SLASH;
    if (!this.opt.allowComments) {
      this.raise('COMMENT_NOT_ALLOWED', 'Comments are not allowed in strict JSON', start);
    }
    this.pos += 2;
    if (isLine) {
      while (this.pos < this.len) {
        const c = this.src.charCodeAt(this.pos);
        if (c === CHAR.LF || c === CHAR.CR) break;
        this.pos++;
      }
    } else {
      while (this.pos < this.len) {
        if (this.src.charCodeAt(this.pos) === CHAR.STAR && this.src.charCodeAt(this.pos + 1) === CHAR.SLASH) {
          this.pos += 2;
          return;
        }
        this.pos++;
      }
      this.raise('UNTERMINATED_COMMENT', 'Unterminated block comment', start);
    }
  }

  // ---- values --------------------------------------------------------------

  private parseValue(depth: number, pointer: string): JsonValue {
    if (depth > this.opt.maxDepth) {
      this.raise('MAX_DEPTH_EXCEEDED', `Maximum nesting depth of ${this.opt.maxDepth} exceeded`, this.pos, pointer);
    }
    this.skipTrivia();
    if (this.pos >= this.len) {
      this.raise('UNEXPECTED_END', 'Unexpected end of input while expecting a value', this.pos, pointer);
    }
    const c = this.src.charCodeAt(this.pos);
    switch (c) {
      case CHAR.LBRACE:
        return this.parseObject(depth, pointer);
      case CHAR.LBRACKET:
        return this.parseArray(depth, pointer);
      case CHAR.QUOTE:
        return this.parseString(pointer);
      case CHAR.MINUS:
        return this.parseNumber(pointer);
      default:
        if (c >= CHAR.ZERO && c <= CHAR.NINE) return this.parseNumber(pointer);
        return this.parseLiteral(pointer);
    }
  }

  private parseObject(depth: number, pointer: string): JsonValue {
    const obj: Record<string, JsonValue> = {};
    this.pos++; // consume {
    this.skipTrivia();
    if (this.charIs(CHAR.RBRACE)) {
      this.pos++;
      return obj;
    }
    // key -> positions, for duplicate tracking
    const keyPositions = new Map<string, Position[]>();
    for (;;) {
      this.skipTrivia();
      if (this.charIs(CHAR.RBRACE)) {
        // trailing comma reached the closer
        if (this.opt.allowTrailingCommas) {
          this.pos++;
          break;
        }
        this.raise('TRAILING_COMMA', 'Trailing comma is not allowed before "}"', this.pos - 1, pointer);
      }
      if (this.pos >= this.len) {
        this.raise('UNEXPECTED_END', 'Unexpected end of input inside an object', this.pos, pointer);
      }
      if (!this.charIs(CHAR.QUOTE)) {
        this.recoverOrRaise(
          'UNEXPECTED_TOKEN',
          `Expected a string key but found ${JSON.stringify(this.currentChar())}`,
          this.pos,
          pointer,
          () => this.parseMember(obj, depth, pointer, keyPositions),
          CHAR.RBRACE,
        );
      } else {
        this.recoverOrRaise(
          'UNEXPECTED_TOKEN',
          'Invalid object member',
          this.pos,
          pointer,
          () => this.parseMember(obj, depth, pointer, keyPositions),
          CHAR.RBRACE,
        );
      }

      this.skipTrivia();
      if (this.charIs(CHAR.COMMA)) {
        this.pos++;
        continue;
      }
      if (this.charIs(CHAR.RBRACE)) {
        this.pos++;
        break;
      }
      if (this.pos >= this.len) {
        this.raise('UNEXPECTED_END', 'Unexpected end of input: expected "," or "}"', this.pos, pointer);
      }
      this.raise('MISSING_COMMA', `Expected "," or "}" but found ${JSON.stringify(this.currentChar())}`, this.pos, pointer);
    }

    this.finalizeDuplicates(keyPositions, pointer);
    return obj;
  }

  private parseMember(
    obj: Record<string, JsonValue>,
    depth: number,
    pointer: string,
    keyPositions: Map<string, Position[]>,
  ): void {
    const keyStart = this.pos;
    const key = this.parseString(pointer) as string;
    // track position of this key occurrence
    const list = keyPositions.get(key);
    const at = locate(this.src, keyStart);
    if (list) list.push(at);
    else keyPositions.set(key, [at]);

    this.skipTrivia();
    if (!this.charIs(CHAR.COLON)) {
      this.raise('MISSING_COLON', `Expected ":" after object key but found ${JSON.stringify(this.currentChar())}`, this.pos, pointer);
    }
    this.pos++; // consume :
    const childPointer = `${pointer}/${escapePointer(key)}`;
    const value = this.parseValue(depth + 1, childPointer);

    const exists = Object.prototype.hasOwnProperty.call(obj, key);
    if (!exists || this.opt.duplicateKeys === 'last') {
      safeAssign(obj as JsonValue as Record<string, JsonValue>, key, value);
    } else if (this.opt.duplicateKeys === 'error' && exists) {
      this.raise('DUPLICATE_KEY', `Duplicate object key ${JSON.stringify(key)}`, keyStart, childPointer);
    }
    // 'first' strategy: keep the existing value (do nothing).
  }

  private finalizeDuplicates(keyPositions: Map<string, Position[]>, pointer: string): void {
    if (!this.opt.trackDuplicates) return;
    for (const [key, positions] of keyPositions) {
      if (positions.length > 1) {
        this.duplicates.push({ key, pointer: `${pointer}/${escapePointer(key)}`, positions });
      }
    }
  }

  private parseArray(depth: number, pointer: string): JsonValue {
    const arr: JsonValue[] = [];
    this.pos++; // consume [
    this.skipTrivia();
    if (this.charIs(CHAR.RBRACKET)) {
      this.pos++;
      return arr;
    }
    let index = 0;
    for (;;) {
      this.skipTrivia();
      if (this.charIs(CHAR.RBRACKET)) {
        if (this.opt.allowTrailingCommas) {
          this.pos++;
          break;
        }
        this.raise('TRAILING_COMMA', 'Trailing comma is not allowed before "]"', this.pos - 1, pointer);
      }
      const childPointer = `${pointer}/${index}`;
      const before = arr.length;
      this.recoverOrRaise(
        'UNEXPECTED_TOKEN',
        'Invalid array element',
        this.pos,
        childPointer,
        () => {
          arr.push(this.parseValue(depth + 1, childPointer));
        },
        CHAR.RBRACKET,
      );
      if (arr.length > before) index++;

      this.skipTrivia();
      if (this.charIs(CHAR.COMMA)) {
        this.pos++;
        continue;
      }
      if (this.charIs(CHAR.RBRACKET)) {
        this.pos++;
        break;
      }
      if (this.pos >= this.len) {
        this.raise('UNEXPECTED_END', 'Unexpected end of input: expected "," or "]"', this.pos, pointer);
      }
      this.raise('MISSING_COMMA', `Expected "," or "]" but found ${JSON.stringify(this.currentChar())}`, this.pos, pointer);
    }
    return arr;
  }

  private parseString(pointer: string): JsonValue {
    const start = this.pos;
    this.pos++; // opening quote
    let out = '';
    let chunkStart = this.pos;
    while (this.pos < this.len) {
      const c = this.src.charCodeAt(this.pos);
      if (c === CHAR.QUOTE) {
        out += this.src.slice(chunkStart, this.pos);
        this.pos++;
        return out;
      }
      if (c === CHAR.BACKSLASH) {
        out += this.src.slice(chunkStart, this.pos);
        this.pos++;
        out += this.readEscape(pointer);
        chunkStart = this.pos;
        continue;
      }
      if (c < 0x20) {
        this.raise('INVALID_STRING', `Unescaped control character (0x${c.toString(16)}) in string`, this.pos, pointer);
      }
      this.pos++;
    }
    this.raise('UNTERMINATED_STRING', 'Unterminated string: missing closing double-quote', start, pointer);
  }

  private readEscape(pointer: string): string {
    if (this.pos >= this.len) {
      this.raise('INVALID_ESCAPE', 'Unterminated escape sequence', this.pos, pointer);
    }
    const c = this.src[this.pos]!;
    this.pos++;
    switch (c) {
      case '"':
        return '"';
      case '\\':
        return '\\';
      case '/':
        return '/';
      case 'b':
        return '\b';
      case 'f':
        return '\f';
      case 'n':
        return '\n';
      case 'r':
        return '\r';
      case 't':
        return '\t';
      case 'u': {
        const hex = this.src.slice(this.pos, this.pos + 4);
        if (hex.length < 4 || !/^[0-9a-fA-F]{4}$/.test(hex)) {
          this.raise('INVALID_ESCAPE', `Invalid unicode escape \\u${hex}`, this.pos - 2, pointer);
        }
        this.pos += 4;
        return String.fromCharCode(parseInt(hex, 16));
      }
      default:
        this.raise('INVALID_ESCAPE', `Invalid escape sequence \\${c}`, this.pos - 2, pointer);
    }
  }

  private parseNumber(pointer: string): JsonValue {
    const start = this.pos;
    if (this.charIs(CHAR.MINUS)) this.pos++;

    // integer part
    if (this.charIs(CHAR.ZERO)) {
      this.pos++;
    } else if (this.isDigit()) {
      while (this.isDigit()) this.pos++;
    } else {
      this.raise('INVALID_NUMBER', 'Invalid number: missing integer digits', start, pointer);
    }

    let isInteger = true;
    // fraction
    if (this.charIs(CHAR.DOT)) {
      isInteger = false;
      this.pos++;
      if (!this.isDigit()) this.raise('INVALID_NUMBER', 'Invalid number: missing digits after decimal point', this.pos, pointer);
      while (this.isDigit()) this.pos++;
    }
    // exponent
    const e = this.src.charCodeAt(this.pos);
    if (e === CHAR.E_LOWER || e === CHAR.E_UPPER) {
      isInteger = false;
      this.pos++;
      const sign = this.src.charCodeAt(this.pos);
      if (sign === CHAR.PLUS || sign === CHAR.MINUS) this.pos++;
      if (!this.isDigit()) this.raise('INVALID_NUMBER', 'Invalid number: missing exponent digits', this.pos, pointer);
      while (this.isDigit()) this.pos++;
    }

    const raw = this.src.slice(start, this.pos);
    if (this.opt.bigInt && isInteger) {
      const asNumber = Number(raw);
      if (!Number.isSafeInteger(asNumber)) {
        return BigInt(raw);
      }
      return asNumber;
    }
    return Number(raw);
  }

  private parseLiteral(pointer: string): JsonValue {
    if (this.src.startsWith('true', this.pos)) {
      this.pos += 4;
      return true;
    }
    if (this.src.startsWith('false', this.pos)) {
      this.pos += 5;
      return false;
    }
    if (this.src.startsWith('null', this.pos)) {
      this.pos += 4;
      return null;
    }
    // Grab the offending word for a helpful message.
    const wordMatch = /^[^\s,}\]]+/.exec(this.src.slice(this.pos, this.pos + 16));
    const word = wordMatch ? wordMatch[0] : this.currentChar();
    this.raise('INVALID_LITERAL', `Unexpected token ${JSON.stringify(word)}; expected a value`, this.pos, pointer);
  }

  // ---- recovery ------------------------------------------------------------

  /**
   * Run `action`; on a recoverable failure (collectAll mode) skip forward to the
   * next comma or the container's closing bracket so more errors can be found.
   */
  private recoverOrRaise(
    _code: JsonErrorCode,
    _message: string,
    _offset: number,
    _pointer: string,
    action: () => void,
    closer: number,
  ): void {
    if (!this.opt.collectAll) {
      action();
      return;
    }
    try {
      action();
    } catch (e) {
      if (e !== RECOVER) throw e;
      this.synchronize(closer);
    }
  }

  /** Skip tokens (respecting nested structures) until a comma or `closer`. */
  private synchronize(closer: number): void {
    let depth = 0;
    while (this.pos < this.len) {
      const c = this.src.charCodeAt(this.pos);
      if (c === CHAR.QUOTE) {
        try {
          this.parseString('');
        } catch {
          this.pos++;
        }
        continue;
      }
      if (c === CHAR.LBRACE || c === CHAR.LBRACKET) {
        depth++;
      } else if (c === CHAR.RBRACE || c === CHAR.RBRACKET) {
        if (depth === 0) return; // leave closer for caller
        depth--;
      } else if (c === CHAR.COMMA && depth === 0) {
        return;
      }
      this.pos++;
      if (depth === 0 && c === closer) return;
    }
  }

  // ---- char helpers --------------------------------------------------------

  private charIs(code: number): boolean {
    return this.src.charCodeAt(this.pos) === code;
  }
  private isDigit(): boolean {
    const c = this.src.charCodeAt(this.pos);
    return c >= CHAR.ZERO && c <= CHAR.NINE;
  }
  private currentChar(): string {
    return this.pos < this.len ? this.src[this.pos]! : '<end of input>';
  }
}

/** Escape a key for use inside a JSON Pointer (RFC 6901). */
export function escapePointer(key: string): string {
  return key.replace(/~/g, '~0').replace(/\//g, '~1');
}

/** Run the scanner and return the value plus collected issues. */
export function scan(src: string, options: Partial<ScanOptions> = {}): ScanResult {
  const opt = { ...DEFAULT_SCAN, ...options };
  const parser = new Parser(src, opt);
  const value = parser.parse();
  return { value, issues: parser.issues, duplicateKeys: parser.duplicates };
}
