import { describe, expect, it } from 'vitest';
import { format, minify, parse, safeParse, stats } from '../src/index.js';

function bigDocument(rows: number) {
  const arr = Array.from({ length: rows }, (_, i) => ({
    id: i,
    name: `item-${i}`,
    active: i % 2 === 0,
    tags: ['a', 'b', 'c'],
    meta: { score: i * 1.5, nested: { deep: i } },
  }));
  return arr;
}

describe('huge JSON', () => {
  it('parses and re-serializes a large document within reasonable time', () => {
    const doc = bigDocument(20_000);
    const json = JSON.stringify(doc);
    const start = performance.now();
    const parsed = parse(json);
    const mini = minify(parsed);
    const elapsed = performance.now() - start;
    expect(mini).toBe(json);
    expect(elapsed).toBeLessThan(5000);
  });

  it('computes stats on a large document', () => {
    const s = stats(bigDocument(10_000));
    expect(s.nodes).toBeGreaterThan(10_000);
    expect(s.types.object).toBeGreaterThan(10_000);
    expect(s.depth).toBeGreaterThanOrEqual(3);
  });

  it('formats a large document without stack overflow', () => {
    const doc = bigDocument(5_000);
    expect(() => format(doc)).not.toThrow();
  });

  it('handles a wide flat object', () => {
    const wide: Record<string, number> = {};
    for (let i = 0; i < 50_000; i++) wide[`k${i}`] = i;
    const json = JSON.stringify(wide);
    expect(safeParse(json).ok).toBe(true);
  });
});
