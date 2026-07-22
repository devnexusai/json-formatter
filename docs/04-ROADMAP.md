# Phase 4 — Implementation Roadmap

| Milestone | Scope | Deliverable | Status |
|---|---|---|---|
| M1 | Foundations | types, error classes, internal scanner, code-frame, walk, guards | ✅ |
| M2 | Core formatter | `format`, `minify`, `beautify`, `normalize`, `sortKeys` | ✅ |
| M3 | Parse | `parse`, `safeParse` (native fast path + tolerant scanner, bigInt) | ✅ |
| M4 | Validation engine | `validate`, `isValid`, duplicate keys, rules hook | ✅ |
| M5 | Repair engine | `repair`, `safeRepair`, `stripComments`, `stripTrailingCommas` | ✅ |
| M6 | Search & paths | `getPath`/`setPath`/`hasPath`, pointers, `search`/`findKeys`/`findValues` | ✅ |
| M7 | Statistics & compare | `stats`, `sizeOf`, `diff`, `equals`, `detectCircular` | ✅ |
| M8 | Optimization | native fast path, buffered output, depth guard, benchmarks | ✅ |
| M9 | Tests | unit, edge, invalid, huge, unicode, perf, regression | ✅ |
| M10 | Documentation | README, API, examples, comparison, FAQ, contributing | ✅ |
| M11 | Examples | React, Vue, Angular, Node, Vanilla, Next.js, Electron | ✅ |
| M12 | CI/CD | lint, test, build, semantic-release, changelog, npm publish | ✅ |
| M13 (post-v1) | Streaming | `createParseStream`, incremental validation | 🔜 |
| M14 (post-v1) | Framework wrappers | `-react`, `-vue`, `-angular` packages | 🔜 |
| M15 (Pro) | Premium | viewer components, schema inference, AI repair | 💎 |

Release plan: cut `v1.0.0` after M12 green. Follow SemVer; breaking changes only on majors.
