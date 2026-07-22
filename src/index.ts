/**
 * `@devnexus/json-formatter` — the complete, fast, framework-agnostic JSON
 * formatter, validator, repairer and toolkit.
 *
 * Every export is a pure, tree-shakeable function. Zero runtime dependencies.
 * @packageDocumentation
 */

// Parsing
export { parse, safeParse } from './core/parse.js';

// Formatting
export { format, minify, beautify, normalize } from './core/format.js';
export type { NormalizeOptions } from './core/format.js';

// Ordering
export { sortKeys } from './core/sort.js';

// Validation
export { validate, isValid } from './validate/validate.js';

// Repair
export { repair, safeRepair, stripComments, stripTrailingCommas } from './repair/repair.js';
export type { RepairOptions } from './repair/repair.js';

// Paths & search
export { getPath, setPath, hasPath, toPointer, parsePointer } from './search/path.js';
export { search, findKeys, findValues } from './search/search.js';
export type { SearchHit, SearchQuery } from './search/search.js';

// Stats & compare
export { stats, sizeOf } from './stats/stats.js';
export type { SizeInfo } from './stats/stats.js';
export { diff, equals, detectCircular } from './compare/diff.js';

// Errors
export { JsonFormatterError, JsonParseError } from './errors.js';
export type { JsonParseErrorInit } from './errors.js';

// Types
export type {
  JsonValue,
  JsonObject,
  JsonArray,
  Indent,
  Eol,
  DuplicateKeyStrategy,
  CircularStrategy,
  JsonErrorCode,
  Position,
  ParseOptions,
  FormatOptions,
  Result,
  JsonIssue,
  JsonIssueLike,
  DuplicateKey,
  RuleContext,
  ValidationRule,
  ValidateOptions,
  ValidationReport,
  SortOptions,
  TypeCounts,
  JsonStats,
  DiffEntry,
  Path,
  Token,
} from './types.js';
