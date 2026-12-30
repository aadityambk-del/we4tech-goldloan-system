import { expect, test } from 'vitest';
import { check } from '../lib/loan';
import { story as s, LOAN } from './numbers';
test('the story the landing page tells is true on its own numbers', () => {
  expect(s.warn).toBeGreaterThan(20);
  expect(s.cross).toBeGreaterThan(s.warn);
  expect(s.early).toBeGreaterThan(14);
  expect(s.ask).toBeGreaterThan(5000);
  // Past the limit once, and it stays past it.
  expect(s.cover.slice(s.cross).every(c => c < LOAN.due)).toBe(true);
  // With the three payments the loan never crosses.
  expect(s.pays.at(-1)).toBeLessThan(s.n);
  s.price.forEach((p, i) => expect(check({ ...LOAN, due: s.saved[i] }, p).status).not.toBe('act'));
});
