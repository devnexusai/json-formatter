/**
 * Validation: {@link validate} (full report) and {@link isValid} (boolean).
 * @packageDocumentation
 */
import { locate } from '../internal/codeframe.js';
import { scan } from '../internal/scanner.js';
import { walk } from '../internal/walk.js';
import type { JsonIssue, JsonValue, Path, Position, RuleContext, ValidateOptions, ValidationReport } from '../types.js';
import { escapePointer } from '../internal/scanner.js';

function pathToPointer(path: Path): string {
  if (path.length === 0) return '';
  return '/' + path.map((p) => escapePointer(String(p))).join('/');
}

/**
 * Validate a JSON string and return a full report. Never throws.
 *
 * Collects **all** reachable syntax errors (unless `bail`), every duplicate key
 * with its positions, and any violations produced by custom `rules` — the
 * extension point for JSON Schema / Zod adapters.
 *
 * @example
 * const report = validate('{"a":1,"a":2}', { duplicateKeys: 'last' });
 * report.duplicateKeys; // [{ key: 'a', ... }]
 */
export function validate(source: string, options: ValidateOptions = {}): ValidationReport {
  // Always collect (never throw); `bail` truncates to the first error afterwards.
  const { value, issues, duplicateKeys } = scan(source, {
    ...options,
    collectAll: true,
    trackDuplicates: true,
  });

  const errors: JsonIssue[] = options.bail ? issues.slice(0, 1) : [...issues];

  // Duplicate keys become issues when the caller asked to treat them as errors.
  if (options.duplicateKeys === 'error') {
    for (const dup of duplicateKeys) {
      const pos = dup.positions[dup.positions.length - 1]!;
      errors.push({
        kind: 'syntax',
        code: 'DUPLICATE_KEY',
        message: `Duplicate object key ${JSON.stringify(dup.key)}`,
        offset: pos.offset,
        line: pos.line,
        column: pos.column,
        pointer: dup.pointer,
      });
    }
  }

  // Run user rules only when the document parsed cleanly enough to have a value.
  if (errors.length === 0 && options.rules && options.rules.length > 0 && value !== undefined) {
    const positions = new Map<string, Position>();
    walk(value, (node) => {
      positions.set(pathToPointer(node.path), locate(source, 0));
    });
    for (const rule of options.rules) {
      walk(value, (node) => {
        const pointer = pathToPointer(node.path);
        const ctx: RuleContext = { pointer, positionOf: (p) => positions.get(p) };
        const out = rule(node.value as JsonValue, ctx);
        if (!out) return;
        const list = Array.isArray(out) ? out : [out];
        for (const issue of list) errors.push({ ...issue, kind: issue.kind ?? 'rule' });
      });
    }
  }

  errors.sort((a, b) => a.offset - b.offset);
  return { valid: errors.length === 0, errors, duplicateKeys };
}

/**
 * Fast boolean validity check. Uses the native parser on the strict path.
 * @example isValid('{"a":1}'); // true
 */
export function isValid(source: string, options: ValidateOptions = {}): boolean {
  const tolerant = options.allowComments || options.allowTrailingCommas || options.bigInt;
  if (!tolerant && !options.rules) {
    try {
      JSON.parse(source);
      return true;
    } catch {
      return false;
    }
  }
  return validate(source, { ...options, bail: true }).valid;
}
