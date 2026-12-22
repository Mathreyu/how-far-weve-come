import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateFacts } from '../src/data/validateFacts.js';
const ok = { id: 'a', chapter: 1, role: 'exhibit', claim: 'c', value: 'v', year: '2025', region: 'World', catch: 'k', checkedBy: 'data', sources: [{ name: 's', url: 'https://x.org' }], checked: '2026-12-21' };
test('complete fact is valid', () => expect(validateFacts([ok])).toEqual([]));
test('missing catch', () => expect(validateFacts([{ ...ok, catch: '' }])).toEqual(['a: missing catch']));
test('no sources', () => expect(validateFacts([{ ...ok, sources: [] }])).toEqual(['a: missing sources']));
test('http source', () => expect(validateFacts([{ ...ok, sources: [{ name: 's', url: 'http://x.org' }] }])).toEqual(['a: source must be https']));
test('duplicate id', () => expect(validateFacts([ok, ok])).toEqual(['a: duplicate id']));
test('real facts are valid', () => expect(validateFacts(JSON.parse(readFileSync('src/data/facts.json', 'utf8')))).toEqual([]));
test('chapter 2 has 4 to 6 exhibits', () => {
  const n = JSON.parse(readFileSync('src/data/facts.json', 'utf8')).filter((f) => f.chapter === 2 && f.role === 'exhibit').length;
  expect(n).toBeGreaterThanOrEqual(4);
  expect(n).toBeLessThanOrEqual(6);
});
