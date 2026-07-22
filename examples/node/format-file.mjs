#!/usr/bin/env node
// Usage: node format-file.mjs <file.json> [--minify] [--repair]
import { readFile, writeFile } from 'node:fs/promises';
import { format, minify, repair, validate } from '@devnexus/json-formatter';

const [, , file, ...flags] = process.argv;
if (!file) {
  console.error('Usage: node format-file.mjs <file.json> [--minify] [--repair]');
  process.exit(1);
}

const raw = await readFile(file, 'utf8');

const report = validate(raw);
if (!report.valid) {
  if (flags.includes('--repair')) {
    const fixed = repair(raw, { indent: 2 });
    await writeFile(file, fixed);
    console.log(`Repaired ${report.errors.length} issue(s) → ${file}`);
    process.exit(0);
  }
  for (const e of report.errors) console.error(`${e.code} ${e.line}:${e.column} — ${e.message}`);
  process.exit(1);
}

const out = flags.includes('--minify') ? minify(raw) : format(raw, { indent: 2, sortKeys: true });
await writeFile(file, out);
console.log(`Formatted ${file}`);
