<p align="center">
  <img src="./assets/logo.png" alt="@devnexus/json-formatter logo" width="128" height="128" />
</p>

<h1 align="center">@devnexus/json-formatter</h1>

<p align="center">
  <strong>Format, validate &amp; repair JSON with rich, positioned errors — one zero-dependency package.</strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@devnexus/json-formatter"><img src="https://img.shields.io/npm/v/@devnexus/json-formatter.svg" alt="npm version"></a>
  <a href="https://github.com/devnexusai/json-formatter/actions"><img src="https://github.com/devnexusai/json-formatter/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen" alt="zero dependencies">
  <img src="https://img.shields.io/badge/tree--shakeable-yes-brightgreen" alt="tree-shakeable">
  <img src="https://img.shields.io/badge/types-included-blue" alt="types included">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license"></a>
</p>

<p align="center">
  <img src="./assets/demo.svg" alt="Animated demo: format, validate and repair JSON" width="92%" />
</p>

<p align="center">
  🌐 <strong>Prefer an online tool?</strong> Use this — plus <strong>100+ free developer utilities</strong> (JSON, Regex, Base64, Git, CSS &amp; more) — at
  <a href="https://devnexus.biz"><strong>devnexus.biz</strong></a>. No install required.
</p>

## Install

```bash
npm install @devnexus/json-formatter
```

<sub>Works in Node.js, Deno, Bun, browsers, workers, and Electron — ESM + CJS, fully typed.</sub>

## Quick example

```ts
import { format, safeParse, repair } from '@devnexus/json-formatter';

// 1 — prettify + sort keys
format('{"b":1,"a":2}', { indent: 2, sortKeys: true });
//→ '{\n  "a": 2,\n  "b": 1\n}'

// 2 — parse safely; never throws, returns a typed Result
const r = safeParse('{ "a": }');
if (!r.ok) console.log(r.error.code, `${r.error.line}:${r.error.column}`, r.error.suggestion);
//→ 'INVALID_LITERAL' '1:8' 'Use lowercase true, false or null…'

// 3 — repair almost-JSON (single quotes, unquoted keys, trailing commas…)
repair("{name: 'Ada', ok: True, tags: ['x' 'y',]");
//→ '{"name":"Ada","ok":true,"tags":["x","y"]}'
```

<sub>👉 <a href="#api">Full API reference</a> · <a href="https://devnexus.biz">Try it online ↗</a></sub>

---

<details>
<summary><strong>📖 Table of contents</strong></summary>

- [Features](#features)
- [Roadmap](#roadmap)
- [Why another JSON library?](#why-another-json-library)
- [Screenshots](#screenshots)
- [API](#api)
- [Configuration](#configuration)
- [Error model](#error-model)
- [Benchmarks](#benchmarks)
- [Comparison table](#comparison-table)
- [Framework examples](#framework-examples)
- [FAQ](#faq)
- [Contributing](#contributing)
- [Release notes](#release-notes)
- [License](#license)

</details>

## Features

- 🎨 **Format / minify / beautify** — configurable indent, EOL, key sorting, circular handling.
- ✅ **Validate** — full report with **all** errors, **duplicate-key detection with positions**, and a **rules hook** for schema engines.
- 🧭 **Rich errors** — every failure carries `code`, `line`, `column`, `offset`, `pointer`, a rendered **code frame** and a fix **suggestion**.
- 🛟 **Safe API** — `safeParse` / `safeRepair` return a typed `Result` and never throw.
- 🔧 **Repair** — fix single quotes, unquoted keys, comments, trailing/missing commas, Python literals and unterminated containers.
- 🔑 **Sort keys**, **strip comments**, **strip trailing commas**, **normalize** whitespace/EOL.
- 🧮 **Stats & size** — node counts, depth, per-type counts, key cardinality, byte/char size.
- 🔍 **Search & paths** — JSON Pointer (RFC 6901) + dot-path `getPath`/`setPath`, `search`/`findKeys`/`findValues`.
- 🧬 **Diff / equals / circular detection**.
- 🔢 **BigInt** preservation, **prototype-pollution** guard, **depth guard**.
- 📦 **Zero dependencies**, **tree-shakeable** pure functions, **ESM + CJS**, **strict types**.

## Why another JSON library?

Today you reach for `jsonlint` + `jsonrepair` + `json-stable-stringify` + `strip-json-comments` + a custom pointer helper — each with a different API and error shape. `@devnexus/json-formatter` unifies all of it behind **one consistent, typed, dependency-free surface**, with the best error DX in the ecosystem. See [`docs/01-RESEARCH.md`](./docs/01-RESEARCH.md) for the full market analysis.

## Roadmap

Shipped and planned. Have a request? [Open an issue](https://github.com/devnexusai/json-formatter/issues) or vote on the [DevNexus board](https://devnexus.biz).

- [x] Formatter (pretty / minify / beautify / normalize)
- [x] Validator with positioned errors + code frames
- [x] Duplicate-key detection
- [x] Repair engine
- [x] Sort keys
- [x] Diff / equals
- [x] Search + JSON Pointer paths
- [x] Stats & size
- [x] BigInt support
- [ ] JSON Schema validation adapter
- [ ] Streaming / incremental parser (huge files)
- [ ] AST / tree viewer component
- [ ] Framework wrappers (`-react`, `-vue`, `-angular`)
- [ ] VS Code extension
- [ ] CLI (`npx @devnexus/json-formatter file.json`)

## Screenshots

> Illustrative UI built on the pure core (see [`examples/`](./examples)). The library itself is headless — these show what its output looks like when rendered.

**Format + validate + stats**

<p align="center">
  <img src="./assets/screenshot-format.svg" alt="Formatting a JSON document with sorted keys and live stats" width="100%" />
</p>

**Rich, positioned errors with a code frame**

<p align="center">
  <img src="./assets/screenshot-error.svg" alt="A positioned JsonParseError showing code, code frame and fix suggestion" width="100%" />
</p>

## API

### Parsing

| Function | Signature | Notes |
|---|---|---|
| `parse` | `parse<T>(source, opts?) => T` | Throws `JsonParseError` with position + code frame. Native fast path. |
| `safeParse` | `safeParse<T>(source, opts?) => Result<T>` | Never throws; returns `{ ok, value } \| { ok, error }`. |

### Formatting

| Function | Signature |
|---|---|
| `format` | `format(input, opts?) => string` |
| `minify` | `minify(input, opts?) => string` |
| `beautify` | `beautify(input, opts?) => string` |
| `normalize` | `normalize(input, opts?) => string` |
| `sortKeys` | `sortKeys(value, opts?) => value` |

`input` may be a **JSON string** (parsed first) or an **already-parsed value**.

### Validation

| Function | Signature |
|---|---|
| `validate` | `validate(source, opts?) => ValidationReport` |
| `isValid` | `isValid(source, opts?) => boolean` |

### Repair

| Function | Signature |
|---|---|
| `repair` | `repair(source, opts?) => string` |
| `safeRepair` | `safeRepair(source, opts?) => Result<string>` |
| `stripComments` | `stripComments(source) => string` |
| `stripTrailingCommas` | `stripTrailingCommas(source) => string` |

### Paths & search

| Function | Signature |
|---|---|
| `getPath` | `getPath(value, path) => value \| undefined` |
| `setPath` | `setPath(value, path, next) => value` (immutable) |
| `hasPath` | `hasPath(value, path) => boolean` |
| `toPointer` / `parsePointer` | path array ⇄ JSON Pointer |
| `search` | `search(value, query) => SearchHit[]` |
| `findKeys` / `findValues` | convenience wrappers over `search` |

`path` accepts a **path array** (`['a', 0, 'b']`), a **JSON Pointer** (`/a/0/b`) or a **dot path** (`a.0.b`).

### Stats & compare

| Function | Signature |
|---|---|
| `stats` | `stats(input) => JsonStats` |
| `sizeOf` | `sizeOf(input) => { bytes, characters, pretty }` |
| `diff` | `diff(a, b) => DiffEntry[]` |
| `equals` | `equals(a, b) => boolean` |
| `detectCircular` | `detectCircular(value) => pointer \| null` |

## Configuration

```ts
interface ParseOptions {
  bigInt?: boolean;                 // preserve unsafe integers as bigint
  allowComments?: boolean;          // tolerate // and block comments
  allowTrailingCommas?: boolean;
  duplicateKeys?: 'last' | 'first' | 'error';
  maxDepth?: number;                // default 10000
  reviver?: (key, value) => unknown;
}

interface FormatOptions {
  indent?: number | '\t' | string;  // default 2
  eol?: '\n' | '\r\n';              // default '\n'
  sortKeys?: boolean;
  circular?: 'throw' | 'marker' | 'null'; // default 'throw'
  parse?: ParseOptions;             // used when input is a string
}

interface ValidateOptions extends ParseOptions {
  rules?: ValidationRule[];         // schema-validation hook
  bail?: boolean;                   // stop at first error
}
```

## Error model

Every parse/validation error is a `JsonParseError` (or a serialized `JsonIssue`) with:

```ts
{
  code: 'INVALID_LITERAL',     // machine-readable JsonErrorCode
  message: 'Unexpected token "@"; expected a value (at 2:5)',
  offset: 17, line: 2, column: 5,
  pointer: '/items/0',         // JSON Pointer to the location, when known
  codeFrame: '  1 | {\n  2 |   "items": [@]\n    |             ^',
  suggestion: 'Use lowercase true, false or null. Quote bare words as strings.',
}
```

`JsonParseError.toJSON()` makes it safe to send to a browser and render inline.

## Benchmarks

Run locally with `npm run bench` (Vitest bench). The happy path defers to native
`JSON.parse` / `JSON.stringify`, so it tracks native speed; the scanner only runs
when you need positions, tolerance, or repair.

| Operation | Strategy |
|---|---|
| `parse` (valid) | native `JSON.parse` |
| `parse` (invalid) | scanner → rich error |
| `minify` / `format` | buffered custom serializer (bigint/circular aware) |
| `validate` | single-pass scanner + duplicate tracking |

## Comparison table

| | this | `jsonlint` | `jsonrepair` | `json5` | native |
|---|---|---|---|---|---|
| Format / minify | ✅ | ❌ | ❌ | ❌ | partial |
| Positioned errors + code frame | ✅ | partial | ❌ | partial | ❌ |
| Duplicate-key detection | ✅ | ❌ | ❌ | ❌ | ❌ |
| Repair | ✅ | ❌ | ✅ | ❌ | ❌ |
| Sort keys / stats / diff / search | ✅ | ❌ | ❌ | ❌ | ❌ |
| Safe (never-throws) API | ✅ | ❌ | ❌ | ❌ | ❌ |
| Zero deps · ESM+CJS · TS | ✅ | partial | ✅ | ✅ | n/a |

## Framework examples

See [`examples/`](./examples): [React](./examples/react), [Vue](./examples/vue),
[Angular](./examples/angular), [Node.js](./examples/node),
[Vanilla JS](./examples/vanilla), [Next.js](./examples/nextjs),
[Electron](./examples/electron). The core is UI-free — every example imports the
same pure functions.

## FAQ

**Is it faster than `JSON.parse`?** No — nothing is. We *use* `JSON.parse` on the
happy path and only fall back to the scanner when you need more (positions,
tolerance, repair).

**Does it throw?** `parse`/`format`/`repair` throw rich errors. `safeParse`/`safeRepair`
never throw. `validate` never throws — it returns a report.

**Tree-shaking?** Yes. Every export is a side-effect-free pure function and the
package sets `"sideEffects": false`. Import only what you use.

**BigInt?** `parse(src, { bigInt: true })` preserves unsafe integers; `format`
serializes bigint without quotes.

**Is it safe against prototype pollution?** Yes — `__proto__`/`constructor`/`prototype`
keys are set as own data properties, never merged onto the prototype chain.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). TL;DR: `npm install`, `npm test`,
`npm run lint`, conventional commits, PRs welcome.

## Release notes

See [CHANGELOG.md](./CHANGELOG.md).

## License

[MIT](./LICENSE) © DevNexus

---

<p align="center">
  <a href="https://devnexus.biz"><img src="./assets/logo.png" alt="DevNexus" width="56" height="56" /></a>
</p>
<p align="center">
  <strong>Built by <a href="https://devnexus.biz">DevNexus</a></strong> — 100+ free developer tools in one place.<br/>
  <sub><a href="https://devnexus.biz">Try the online JSON formatter ↗</a> · <a href="https://devnexus.biz">Explore Regex, Base64, Git &amp; CSS tools ↗</a></sub>
</p>
