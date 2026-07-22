# Changelog

All notable changes to this project are documented here. This project adheres to
[Semantic Versioning](https://semver.org/) and the format of
[Keep a Changelog](https://keepachangelog.com/). Releases are automated via
[semantic-release](https://github.com/semantic-release/semantic-release).

## [1.0.0] - 2026-07-23

### Added

- **Formatting**: `format`, `minify`, `beautify`, `normalize` with configurable
  indent, EOL, key sorting, BigInt output and circular-reference strategies.
- **Parsing**: `parse` (throws rich, positioned errors) and `safeParse`
  (`Result`, never throws), with a native fast path and a tolerant scanner
  (comments, trailing commas, BigInt, duplicate-key strategies).
- **Validation**: `validate` (full report: all syntax errors, duplicate keys with
  positions, custom `rules` hook) and `isValid`.
- **Repair**: `repair`, `safeRepair`, `stripComments`, `stripTrailingCommas`.
- **Paths & search**: `getPath`, `setPath`, `hasPath`, `toPointer`,
  `parsePointer`, `search`, `findKeys`, `findValues`.
- **Stats & compare**: `stats`, `sizeOf`, `diff`, `equals`, `detectCircular`.
- **Ordering**: `sortKeys`.
- Rich error model (`JsonParseError` with code, position, code frame, suggestion).
- Zero runtime dependencies, ESM + CJS builds, full TypeScript types,
  tree-shakeable exports, prototype-pollution and depth guards.
