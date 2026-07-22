/**
 * Rich, positioned error types.
 * @packageDocumentation
 */
import type { JsonErrorCode, JsonIssueLike, Position } from './types.js';

/** Base class for every error thrown by the library. */
export class JsonFormatterError extends Error {
  override readonly name: string = 'JsonFormatterError';
  readonly code: JsonErrorCode;

  constructor(code: JsonErrorCode, message: string) {
    super(message);
    this.code = code;
    // Restore prototype chain when compiled down to ES5-style output.
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Details used to construct a {@link JsonParseError}. */
export interface JsonParseErrorInit {
  code: JsonErrorCode;
  message: string;
  offset: number;
  line: number;
  column: number;
  pointer?: string;
  codeFrame?: string;
  suggestion?: string;
}

/**
 * An error raised while parsing or validating JSON. Carries the exact source
 * position, a rendered code frame, a machine-readable {@link JsonErrorCode} and,
 * where possible, a human-friendly fix suggestion.
 */
export class JsonParseError extends JsonFormatterError implements JsonIssueLike {
  override readonly name = 'JsonParseError';
  readonly offset: number;
  readonly line: number;
  readonly column: number;
  readonly pointer?: string;
  readonly codeFrame?: string;
  readonly suggestion?: string;

  constructor(init: JsonParseErrorInit) {
    const location = `${init.line}:${init.column}`;
    super(init.code, `${init.message} (at ${location})`);
    this.offset = init.offset;
    this.line = init.line;
    this.column = init.column;
    this.pointer = init.pointer;
    this.codeFrame = init.codeFrame;
    this.suggestion = init.suggestion;
    Object.setPrototypeOf(this, JsonParseError.prototype);
  }

  /** The bare source position. */
  get position(): Position {
    return { offset: this.offset, line: this.line, column: this.column };
  }

  /** Serializable form, safe to send across a wire or render in a UI. */
  toJSON(): JsonIssueLike {
    return {
      code: this.code,
      message: this.message,
      offset: this.offset,
      line: this.line,
      column: this.column,
      pointer: this.pointer,
      codeFrame: this.codeFrame,
      suggestion: this.suggestion,
    };
  }
}
