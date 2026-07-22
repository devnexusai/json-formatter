/**
 * Public type definitions for `@devnexus/json-formatter`.
 * @packageDocumentation
 */

/** Any value that a JSON document can represent once parsed. */
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | bigint
  | JsonObject
  | JsonArray;

/** A JSON object. */
export interface JsonObject {
  [key: string]: JsonValue;
}

/** A JSON array. */
export type JsonArray = JsonValue[];

/** Indentation: a number of spaces, a tab, or an explicit indent string. */
export type Indent = number | '\t' | string;

/** Line ending style. */
export type Eol = '\n' | '\r\n';

/** Strategy for how duplicate object keys are handled while parsing. */
export type DuplicateKeyStrategy = 'last' | 'first' | 'error';

/** Strategy for serializing circular references. */
export type CircularStrategy = 'throw' | 'marker' | 'null';

/** Machine-readable error codes emitted by the scanner and validators. */
export type JsonErrorCode =
  | 'UNEXPECTED_TOKEN'
  | 'UNEXPECTED_END'
  | 'INVALID_NUMBER'
  | 'INVALID_STRING'
  | 'INVALID_ESCAPE'
  | 'INVALID_LITERAL'
  | 'UNTERMINATED_STRING'
  | 'UNTERMINATED_COMMENT'
  | 'TRAILING_COMMA'
  | 'MISSING_COMMA'
  | 'MISSING_COLON'
  | 'DUPLICATE_KEY'
  | 'TRAILING_CHARACTERS'
  | 'MAX_DEPTH_EXCEEDED'
  | 'COMMENT_NOT_ALLOWED'
  | 'RULE_VIOLATION'
  | 'EMPTY_INPUT'
  | 'CIRCULAR_REFERENCE';

/** A source position, both as a flat offset and as 1-based line/column. */
export interface Position {
  /** Zero-based character offset into the source. */
  offset: number;
  /** One-based line number. */
  line: number;
  /** One-based column number. */
  column: number;
}

/** Options controlling {@link parse} and {@link safeParse}. */
export interface ParseOptions {
  /** Preserve integers that overflow `Number.MAX_SAFE_INTEGER` as `bigint`. Default `false`. */
  bigInt?: boolean;
  /** Tolerate line (`//`) and block comments. Default `false`. */
  allowComments?: boolean;
  /** Tolerate a trailing comma before `}` or `]`. Default `false`. */
  allowTrailingCommas?: boolean;
  /** How to resolve duplicate object keys. Default `'last'` (native behaviour). */
  duplicateKeys?: DuplicateKeyStrategy;
  /** Maximum nesting depth before bailing out. Default `10000`. */
  maxDepth?: number;
  /** Standard `JSON.parse`-style reviver, applied after parsing. */
  reviver?: (this: unknown, key: string, value: unknown) => unknown;
}

/** Options controlling {@link format}, {@link minify} and {@link beautify}. */
export interface FormatOptions {
  /** Indentation width/character. Default `2`. Ignored by {@link minify}. */
  indent?: Indent;
  /** Line ending. Default `'\n'`. */
  eol?: Eol;
  /** Sort object keys before emitting. Default `false`. */
  sortKeys?: boolean;
  /** How to handle circular references. Default `'throw'`. */
  circular?: CircularStrategy;
  /** When the input is a string, parse options used to read it first. */
  parse?: ParseOptions;
}

/** A discriminated result that never throws. */
export type Result<T> =
  | { ok: true; value: T; error?: undefined }
  | { ok: false; value?: undefined; error: JsonIssueLike };

/** The minimal error shape carried by a failed {@link Result}. */
export interface JsonIssueLike {
  code: JsonErrorCode;
  message: string;
  offset: number;
  line: number;
  column: number;
  pointer?: string;
  codeFrame?: string;
  suggestion?: string;
}

/** A single validation/syntax issue. */
export interface JsonIssue extends JsonIssueLike {
  /** `'syntax'` for grammar problems, `'rule'` for user-rule violations. */
  kind: 'syntax' | 'rule';
}

/** A duplicated object key together with every position it occurred at. */
export interface DuplicateKey {
  key: string;
  pointer: string;
  positions: Position[];
}

/** Context handed to a custom validation rule. */
export interface RuleContext {
  /** JSON Pointer to the current value. */
  pointer: string;
  /** Positions of nodes, keyed by pointer, when available. */
  positionOf: (pointer: string) => Position | undefined;
}

/** A user-supplied validation rule (the schema-hook extension point). */
export type ValidationRule = (
  value: JsonValue,
  ctx: RuleContext,
) => JsonIssue[] | JsonIssue | void;

/** Options controlling {@link validate}. */
export interface ValidateOptions extends ParseOptions {
  /** Custom rules run against the parsed document. */
  rules?: ValidationRule[];
  /** Stop after the first syntax error instead of collecting more. Default `false`. */
  bail?: boolean;
}

/** The report returned by {@link validate}. */
export interface ValidationReport {
  valid: boolean;
  errors: JsonIssue[];
  duplicateKeys: DuplicateKey[];
}

/** Options controlling {@link sortKeys}. */
export interface SortOptions {
  /** Recurse into nested objects/arrays. Default `true`. */
  deep?: boolean;
  /** Sort direction when no `compare` is given. Default `'asc'`. */
  order?: 'asc' | 'desc';
  /** Custom key comparator; overrides `order`. */
  compare?: (a: string, b: string) => number;
}

/** Per-type node counts produced by {@link stats}. */
export interface TypeCounts {
  object: number;
  array: number;
  string: number;
  number: number;
  boolean: number;
  null: number;
}

/** The document metrics returned by {@link stats}. */
export interface JsonStats {
  /** Total number of value nodes. */
  nodes: number;
  /** Maximum nesting depth (root object/array = 1). */
  depth: number;
  /** Counts of each value type. */
  types: TypeCounts;
  /** Total number of object keys (including duplicates across objects). */
  keys: number;
  /** Number of distinct key names. */
  uniqueKeys: number;
  /** Byte length of the input (UTF-8) or of `format(value)` if a value was given. */
  bytes: number;
  /** Character length. */
  characters: number;
}

/** One structural difference produced by {@link diff}. */
export interface DiffEntry {
  /** `add`: only in `b`; `remove`: only in `a`; `change`: present in both but different. */
  type: 'add' | 'remove' | 'change';
  /** JSON Pointer to the differing location. */
  pointer: string;
  /** Value in the left-hand document (`undefined` for `add`). */
  before?: JsonValue;
  /** Value in the right-hand document (`undefined` for `remove`). */
  after?: JsonValue;
}

/** A path expressed as an array of string keys / numeric indices. */
export type Path = Array<string | number>;

/** A single lexer token. */
export interface Token {
  type:
    | 'lbrace'
    | 'rbrace'
    | 'lbracket'
    | 'rbracket'
    | 'colon'
    | 'comma'
    | 'string'
    | 'number'
    | 'true'
    | 'false'
    | 'null'
    | 'comment'
    | 'eof';
  /** Raw source slice of the token. */
  raw: string;
  /** Decoded value for `string`/`number`/literal tokens. */
  value?: JsonValue;
  start: number;
  end: number;
}
