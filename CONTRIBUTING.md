# Contributing to @devnexus/json-formatter

Thanks for helping build the best JSON toolkit on npm! 🎉

## Getting started

```bash
git clone https://github.com/devnexus/json-formatter.git
cd json-formatter
npm install
npm test
```

## Scripts

| Command | What it does |
|---|---|
| `npm run build` | Build ESM + CJS + type declarations (tsup) |
| `npm test` | Run the Vitest suite |
| `npm run test:coverage` | Run tests with coverage (thresholds enforced) |
| `npm run bench` | Run performance benchmarks |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |

## Ground rules

1. **Zero runtime dependencies.** Do not add a runtime dependency without a strong,
   discussed reason. Dev dependencies are fine.
2. **Pure functions.** Public exports must be side-effect-free and tree-shakeable.
   The only classes are the error types.
3. **Strict types.** No `any` in public signatures. Keep `tsc` strict-clean.
4. **Tests required.** New behaviour needs unit tests; bug fixes need a regression test.
   Keep coverage above the configured thresholds.
5. **One scanner.** New syntax-level features should extend `src/internal/scanner.ts`
   rather than adding a parallel parser.

## Commit convention

We use [Conventional Commits](https://www.conventionalcommits.org/) so that
semantic-release can version and changelog automatically:

- `feat: …` → minor release
- `fix: …` → patch release
- `feat!:` / `BREAKING CHANGE:` → major release
- `docs:`, `test:`, `chore:`, `refactor:`, `perf:` → no release (except `perf`)

## Pull requests

- Branch from `main`.
- Ensure `npm run lint`, `npm run typecheck`, and `npm test` are green.
- Describe the change and link any related issue.
- Keep PRs focused and small where possible.

## Reporting bugs

Open an issue with a **minimal reproduction** (the input JSON string and the call
you made). Positioned error output (`error.toJSON()`) is very helpful.
