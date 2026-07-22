import { bench, describe } from 'vitest';
import { format, minify, parse, stats, validate } from '../src/index.js';

const doc = Array.from({ length: 5000 }, (_, i) => ({
  id: i,
  name: `item-${i}`,
  active: i % 2 === 0,
  tags: ['a', 'b', 'c'],
  meta: { score: i * 1.5 },
}));
const json = JSON.stringify(doc);

describe('parse', () => {
  bench('@devnexus parse (native fast path)', () => {
    parse(json);
  });
  bench('native JSON.parse', () => {
    JSON.parse(json);
  });
});

describe('format', () => {
  bench('@devnexus format (pretty)', () => {
    format(doc);
  });
  bench('JSON.stringify (pretty)', () => {
    JSON.stringify(doc, null, 2);
  });
  bench('@devnexus minify', () => {
    minify(doc);
  });
});

describe('analysis', () => {
  bench('validate', () => {
    validate(json);
  });
  bench('stats', () => {
    stats(doc);
  });
});
