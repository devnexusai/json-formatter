# Phase 3 — Architecture

## Design principles

- **Pure functions, functional core.** No classes for logic (errors are the only class).
  Every export is a stand-alone, side-effect-free function → tree-shakeable.
- **One scanner, many features.** A single hand-written tokenizer/parser (`internal/scanner.ts`)
  produces tokens + positions. Validation, duplicate detection, comment stripping, and repair
  all reuse it. No duplicated grammar logic.
- **Fast path first.** `parse`/`validate` try native `JSON.parse` first; the scanner runs only
  when we need positions, tolerance, or a detailed report.
- **Consistent options & results.** Shared option/result shapes across the surface.

## Folder structure

```
src/
  index.ts            # public barrel — re-exports the whole API
  types.ts            # public types (Options, Result, Stats, DiffEntry, Token…)
  errors.ts           # JsonFormatterError + JsonParseError (rich, positioned)
  core/
    parse.ts          # parse, safeParse (fast native path + scanner fallback)
    format.ts         # format, minify, beautify, normalize
    sort.ts           # sortKeys
  validate/
    validate.ts       # validate, isValid  (report with all errors + duplicates)
  repair/
    repair.ts         # repair, safeRepair, stripComments, stripTrailingCommas
  search/
    path.ts           # getPath, setPath, hasPath, toPointer, parsePointer
    search.ts         # search, findKeys, findValues
  stats/
    stats.ts          # stats, sizeOf
  compare/
    diff.ts           # diff, equals
  internal/
    scanner.ts        # tokenizer + recursive-descent parser with positions
    codeframe.ts      # renders a source code frame around an error
    walk.ts           # shared recursive value walker (used by stats/search/sort/diff)
    is.ts             # tiny type guards
```

## Public API (barrel)

```ts
// parsing
parse, safeParse
// formatting
format, minify, beautify, normalize
// ordering
sortKeys
// validation
validate, isValid
// repair
repair, safeRepair, stripComments, stripTrailingCommas
// paths & search
getPath, setPath, hasPath, toPointer, parsePointer, search, findKeys, findValues
// stats & compare
stats, sizeOf, diff, equals, detectCircular
// errors & types
JsonFormatterError, JsonParseError, and all TS types
```

## Key types

```ts
type Indent = number | '\t' | string;
type Eol = '\n' | '\r\n';

interface ParseOptions {
  bigInt?: boolean;         // preserve large ints as BigInt
  allowComments?: boolean;  // tolerate // and /* */
  allowTrailingCommas?: boolean;
  duplicateKeys?: 'last' | 'first' | 'error';
  reviver?: (key: string, value: unknown) => unknown;
}

interface FormatOptions {
  indent?: Indent;          // default 2
  eol?: Eol;                // default '\n'
  sortKeys?: boolean;       // default false
  circular?: 'throw' | 'marker' | 'null'; // default 'throw'
  bigInt?: boolean;
}

type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: JsonParseError };

interface ValidationReport {
  valid: boolean;
  errors: JsonIssue[];      // syntax + rule errors, positioned
  duplicateKeys: DuplicateKey[];
}
```

## Error class design

`JsonParseError extends Error` carries: `code` (enum string), `message` (human),
`offset`, `line`, `column`, `pointer` (JSON Pointer to the location when known),
`codeFrame` (rendered string), and `suggestion`. `toJSON()` makes it serializable for UIs.

## Validation layer

`validate` returns a report (does not throw), collecting **all** syntax errors reachable,
plus duplicate keys with every offending position, plus optional user `rules`
(`(value, ctx) => JsonIssue[] | void`) — the extensibility hook for schema engines.

## Performance strategy

- Native `JSON.parse`/`stringify` on the happy path.
- Scanner is single-pass, index-based (no substring slicing in hot loops), char-code comparisons.
- Shared `walk` avoids re-implementing recursion per feature.
- Formatting uses array-join buffering, not string `+=`.

## Memory optimization

- No intermediate AST retained after parse (values map straight to JS values).
- Scanner streams tokens on demand; positions are integer offsets, resolved to line/col lazily.
- Circular detection uses a `WeakSet` seen-tracker.

## Security considerations

- No `eval`/`Function`. Pure lexing/recursion.
- Prototype-pollution guard: `__proto__` / `constructor` / `prototype` keys are set as own
  data properties via `Object.defineProperty`, never merged onto the prototype chain.
- Depth guard (`maxDepth`, default generous) to bound stack use on hostile input.
- No network, no filesystem, no globals mutated.

## Future extensibility

- `rules` hook → JSON Schema / Zod adapters as separate packages.
- Scanner already emits tokens → streaming + incremental parsing land without API breaks.
- Thin framework wrappers (`@devnexus/json-formatter-react`, `-vue`, `-angular`) consume the
  pure core; the core stays UI-free.
