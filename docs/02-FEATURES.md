# Phase 2 — Feature Planning

Legend: ✅ shipped in v1 (this build) · 🔜 planned open-source · 💎 DevNexus Pro (premium).

## Core

| Feature | API | Status |
|---|---|---|
| Pretty format | `format(input, { indent })` | ✅ |
| Minify | `minify(input)` | ✅ |
| Beautify (format alias w/ defaults) | `beautify(input)` | ✅ |
| Validate | `validate(input)` → report | ✅ |
| Is valid (boolean) | `isValid(input)` | ✅ |
| Parse (throws rich error) | `parse(input, opts)` | ✅ |
| Safe parse (Result, never throws) | `safeParse(input, opts)` | ✅ |
| Configurable indentation (n spaces / tab) | `{ indent: 2 \| '\t' }` | ✅ |
| Preserve key order | default | ✅ |
| Sort object keys | `sortKeys(value, { deep, order, compare })` | ✅ |
| Detect duplicate keys (+positions) | `validate` / `findDuplicateKeys` | ✅ |
| Strip comments (`//`, `/* */`) | `stripComments(input)` | ✅ |
| Remove trailing commas | `stripTrailingCommas` / repair | ✅ |
| Normalize line endings | `normalize(input, { eol })` | ✅ |
| JSON repair (best-effort fix) | `repair(input)` | ✅ |
| JSON statistics | `stats(input)` | ✅ |
| JSON byte-size calculation | `sizeOf(input)` | ✅ |
| Path get/set (JSON Pointer + dot) | `getPath` / `setPath` | ✅ |
| Deep search (keys/values/predicate) | `search(value, query)` | ✅ |
| Find keys / find values | `findKeys` / `findValues` | ✅ |
| Circular reference detection | `detectCircular(value)` | ✅ |
| Circular-safe stringify | `format(value, { circular: 'marker' })` | ✅ |
| JSON comparison / diff | `diff(a, b)` | ✅ |
| Error highlighting (code frame) | `error.codeFrame` | ✅ |
| Position information (line/col/offset) | on every error | ✅ |
| BigInt / large-number preservation | `{ bigInt: true }` | ✅ |
| Schema validation hooks | `validate(input, { rules })` | ✅ (hook surface) |
| Streaming support | 🔜 `createParseStream()` | 🔜 |
| Large-file optimization | fast native path + lazy scanner | ✅ (partial) |

## Developer Experience

- Helpful, human-readable + machine-readable errors (`code` + `message` + `suggestion`).
- Fully typed public API, no `any` in signatures; discriminated-union `Result` types.
- IntelliSense/auto-completion via exhaustive JSDoc on every export.
- Tree-shakeable: every feature is a named export of a pure function, no side effects.
- Sync API everywhere; `async` variants where the work can be offloaded.
- Dual `parse`/`safeParse` ergonomics; consistent options object shape across functions.
- Zero runtime dependencies.

## Future Premium Features (DevNexus Pro) 💎

- Visual tree/diff viewer components (React/Vue/Angular) with virtualization for huge docs.
- JSON Schema **inference** (generate a schema from samples).
- AI-assisted repair & "explain this error" natural-language hints.
- Cloud-shareable formatted snippets + permalinks.
- Multi-document workspace, saved formatting profiles, team presets.
- JSONPath / JMESPath advanced query engine + saved queries.
- Real-time collaborative editing of JSON documents.
- Enterprise: audit logging, redaction of secrets/PII on format, policy rules.
