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
test('chapter 2 has 4 to 7 exhibits', () => {
  const n = JSON.parse(readFileSync('src/data/facts.json', 'utf8')).filter((f) => f.chapter === 2 && f.role === 'exhibit').length;
  expect(n).toBeGreaterThanOrEqual(4);
  expect(n).toBeLessThanOrEqual(7);
});
test('every still picture in the text version is a different picture', async () => {
  const { readdirSync } = await import('node:fs'); const { createHash } = await import('node:crypto');
  const hashes = readdirSync('src/art').filter((f) => f.endsWith('.webp')).map((f) => createHash('md5').update(readFileSync(`src/art/${f}`)).digest('hex'));
  expect(new Set(hashes).size).toBe(hashes.length);
});
test('the quiz is not only good news, and estimates are labelled', async () => {
  const { GUESSES, verdict } = await import('../src/data/guesses.js');
  expect(GUESSES.some((q) => verdict(q, q.start) === 'worse')).toBe(true); // at least one trend runs the wrong way
  expect(GUESSES.find((q) => q.factId === 'richer-future').source).toBe('Estimate');
});
test('numbers never use the pixel font, whose 5 looks like an 8', () => {
  const css = readFileSync('src/style.css', 'utf8'); const digits = css.match(/@font-face \{[^}]*'Digits'[^}]*\}/)?.[0] ?? '';
  expect(digits).toContain('U+0030-0039'); expect(css.match(/(?<!'Digits', )'Pixelify Sans'/g)).toBeNull();
});
