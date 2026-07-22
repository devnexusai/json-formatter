# Phase 1 — Market Research

> Snapshot of the JSON tooling ecosystem used to position `@devnexus/json-formatter`.
> Metrics are approximate orders of magnitude drawn from the npm/GitHub ecosystem as of the
> analysis window; they are used for *positioning*, not as exact live figures.

## 1. Competitor Comparison Table

| Library | Primary job | ~npm weekly | ~GitHub★ | Deps | TS types | Bundle (min) | Notes |
|---|---|---:|---:|---|---|---:|---|
| `JSON` (native) | parse/stringify | n/a | n/a | 0 | built-in | 0 | Baseline. No position info, no repair, cryptic errors. |
| `jsonlint` | validate | ~1M | ~2k | few | community | ~40kB | Old, CLI-oriented, weak error frames. |
| `json5` | parse superset (comments, trailing commas) | ~30M | ~6k | 0 | bundled | ~12kB | Great tolerance, but a *different grammar*, not a formatter/validator. |
| `jsonc-parser` (MS) | tolerant parse + edits | ~20M | ~1k | 0 | excellent | ~15kB | Powers VS Code; scanner + error codes. No repair/format/stats. |
| `jsonrepair` | repair broken JSON | ~2M | ~2.5k | 0 | good | ~10kB | Best-in-class repair; no validation report, stats, search. |
| `strip-json-comments` | strip comments | ~40M | ~500 | 0 | good | ~1kB | Single-purpose. |
| `json-stable-stringify` | deterministic stringify | ~20M | ~1.3k | 1 | community | ~3kB | Key sorting only. |
| `fast-json-stringify` | schema-driven serialize | ~5M | ~2.7k | several | good | large | Needs a schema; server-only feel. |
| `ajv` | JSON Schema validation | ~120M | ~13k | few | excellent | large | Schema validation, not formatting/DX. |
| `detect-indent` | infer indentation | ~40M | ~500 | 0 | good | ~1kB | Single-purpose. |
| `flatted` / `circular-json` | (de)serialize cycles | ~30M | ~2k | 0 | good | ~2kB | Cycle handling only. |
| `stream-json` / `clarinet` | streaming SAX parse | ~2M | ~1.6k | few | partial | medium | Streaming only, awkward API. |
| `prettier` | format many languages | ~40M | ~49k | many | good | huge | Formats JSON well but is a heavyweight toolchain, not a library API. |
| `react-json-view` | UI viewer | ~2M | ~3k | React | good | large | Rendering, React-only. |

**Takeaway:** the ecosystem is *fragmented into single-purpose tools*. A developer who wants
"format + validate with good errors + repair + sort + stats + search" today must install and
glue together 4–6 packages, each with a different API, error shape, and type story.

## 2. Strengths (of the field)

- Native `JSON` is universal and extremely fast for the happy path.
- `jsonc-parser` and `json5` are excellent at tolerant scanning.
- `jsonrepair` genuinely fixes real-world broken JSON.
- `ajv` is the schema-validation standard.
- Best single-purpose packages are tiny and zero-dependency.

## 3. Weaknesses

- **Fragmentation** — no single cohesive, framework-agnostic toolkit.
- **Poor error DX** — native errors like `Unexpected token < in JSON at position 12` give no
  line/column, no code frame, no machine-readable code.
- **Throw-only APIs** — most parse via exceptions; few offer a `Result`-style safe path.
- **Inconsistent typing** — several rely on `@types/*` community stubs.
- **No duplicate-key detection** — native `JSON.parse` silently keeps the last duplicate.
- **No unified stats/metrics** — depth, node counts, size are DIY.
- **Weak large-input story** — few give streaming *and* an ergonomic sync API.

## 4. Missing Features (gaps we can own)

- A single API surface for **format + minify + validate + parse + repair + sort + search + stats + diff**.
- **Rich, machine-readable errors**: `{ code, message, line, column, offset, pointer, codeFrame, suggestion }`.
- **Duplicate-key detection** with all offending positions.
- **Result-typed safe API** (`{ ok: true, value } | { ok: false, error }`) — never throws.
- **Deterministic sort** with locale/numeric options + preserve-order mode.
- **JSON Pointer (RFC 6901) + dot-path** get/set/search in one place.
- **Stats**: depth, counts by type, key cardinality, largest node, byte size.
- **Structural diff/compare**.
- First-class **ESM + CJS + tree-shaking + zero runtime deps**.

## 5. Frequently Requested Features (recurring across issue trackers)

- "Tell me *where* the error is" (line/column/frame) — the #1 ask against native + jsonlint.
- Trailing-comma / comment tolerance without switching to JSON5 grammar.
- Detect duplicate keys.
- Stable key ordering for diffs and snapshots.
- Repair "almost-JSON" pasted from logs/LLMs.
- BigInt / large-number preservation.
- Handle huge files without blowing the heap.

## 6. Pain Points

- Gluing multiple libraries with clashing APIs and error shapes.
- Cryptic parse errors that don't point at the source.
- Silent data loss on duplicate keys.
- `JSON.stringify` precision loss on big integers.
- No consistent way to walk/query a document by path.

## 7. Performance Comparison (qualitative)

- Native `JSON.parse` is the speed ceiling for valid input; we defer to it on the happy path.
- Tolerant/repair parsers are 3–10× slower — acceptable because they run on the *error* path.
- Streaming parsers win on memory for >100MB inputs but lose ergonomics.
- **Our strategy:** fast path = native; only fall back to the hand-written scanner when we need
  positions, tolerance, or repair. Best of both.

## 8. UX Comparison

- `jsonrepair`, `strip-json-comments`, `json5`: clean single-function ergonomics — good model.
- `ajv`, `fast-json-stringify`: powerful but ceremony-heavy (compile steps, schemas).
- `prettier`: great output, but it's a toolchain, not an embeddable API.
- **Our target UX:** one import, tiny pure functions, great IntelliSense, safe + throwing
  variants, and errors you can render directly in a UI.

## 9. What Makes `@devnexus/json-formatter` Unique

1. **One cohesive toolkit** replacing 4–6 packages, one consistent error model.
2. **Best-in-class errors** — line/column/offset/pointer + rendered code frame + fix suggestion.
3. **Dual API** — `parse` (throws) and `safeParse` (Result), everywhere.
4. **Native-fast happy path**, tolerant scanner only on fallback.
5. **Duplicate-key detection** with positions (data-integrity feature nobody bundles).
6. **Unified path layer** (JSON Pointer + dot path) for get/set/search/diff.
7. **Zero runtime dependencies**, fully tree-shakeable, ESM + CJS, strict types.
8. **Framework-agnostic core** designed for thin React/Vue/Angular wrappers later.
