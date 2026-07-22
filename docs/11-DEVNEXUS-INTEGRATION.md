# Phase 11 — DevNexus Integration

## 1. How DevNexus (the website) uses this package

The DevNexus web app consumes the **pure core** directly:

- The online **JSON Formatter / Validator** tool wires `safeParse` + `format` to the editor,
  rendering `error.codeFrame` / `error.suggestion` inline (see the framework examples).
- The **"Fix my JSON"** action calls `repair()` and offers a one-click apply.
- Document panels use `stats()` / `sizeOf()` for the metrics sidebar and `diff()` for the
  "compare two payloads" view.
- Because the package is dependency-free and isomorphic, the same functions run in the
  browser editor **and** in Next.js Edge API routes (`examples/nextjs`) for shareable links.

## 2. How other DevNexus packages reuse it

`@devnexus/json-formatter` is a **foundational, side-effect-free primitive**. Other packages
depend on it without pulling UI or heavy deps:

- `@devnexus/api-client` → `safeParse` for response bodies with positioned errors in logs.
- `@devnexus/config` → `validate` + `rules` to lint config files, `repair` for lenient loading.
- `@devnexus/logger` → `minify` / circular-safe `format` for structured log lines.
- `@devnexus/cli` → `format`/`sortKeys` for deterministic file output and snapshot diffs.

Because every export is tree-shakeable, a consumer importing only `safeParse` ships nothing else.

## 3. How React / Angular / Vue wrappers are built later

The core stays UI-free; wrappers are **thin adapters** over the same functions:

- `@devnexus/json-formatter-react` → hooks like `useJsonFormat(text, options)` returning
  `{ output, error, stats }` (memoized), plus a headless `<JsonError error={...} />` renderer.
- `@devnexus/json-formatter-vue` → a `useJsonFormat` composable + SFC.
- `@devnexus/json-formatter-angular` → an injectable `JsonFormatService` + standalone component.

Each wrapper lists the core as a peer/normal dependency and adds only framework glue —
no re-implementation of parsing/formatting logic. The examples in `examples/` are the
reference implementations these wrappers formalize.

## 4. How premium features extend this package (DevNexus Pro)

Extension points are already in place so Pro builds **on top of**, not **forks of**, the core:

- **`rules` hook** in `validate` → JSON Schema / Zod adapters and org policy rules.
- **Scanner tokens** (`Token` type) → streaming/incremental parsing and a virtualized tree
  viewer without touching the public API.
- **`Result` + serializable errors** → server-side "explain this error" (AI) and shareable
  permalinks consume `error.toJSON()` as-is.
- **Path layer** (`getPath`/`setPath`/pointers) → JSONPath/JMESPath query engine and
  collaborative editing operate on the same pointer model.

Pro packages depend on the OSS core and register capabilities; the core never imports Pro.

## 5. Backward-compatibility policy

- **SemVer, strictly.** Breaking changes only in a major; new options are additive with
  safe defaults (e.g. `bigInt` defaults `false`, so behaviour is unchanged unless opted in).
- **Stable error contract.** `JsonErrorCode` values are additive-only; existing codes are
  never repurposed. `error.toJSON()` shape is part of the public contract.
- **One scanner, extended not replaced** — new syntax features add tokens/options rather than
  changing existing output.
- **Deprecation path.** Anything to be removed is `@deprecated` for at least one minor with a
  documented replacement before a major drops it.
- **Automated guarantees.** CI runs the regression suite (native-JSON parity + locked edge
  cases) and coverage thresholds on Node 18/20/22 for every PR; semantic-release derives the
  version bump from conventional commits, so breaking changes cannot ship as a patch.
