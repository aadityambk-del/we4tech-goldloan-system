import { expect, test } from 'vitest';
import { change, market } from './market';
test('sample year ends at the price in use and is well formed', () => {
  const d = market(12000);
  expect(d.at(-1)!.close).toBeCloseTo(12000, 6);
  expect(d.every(c => c.low <= Math.min(c.open, c.close) && c.high >= Math.max(c.open, c.close))).toBe(true);
  expect(new Set(d.map(c => c.time)).size).toBe(d.length);
});
test('the last 30 days average close to the 12,450 shown beside it', () => {
  const m = market(12000).slice(-22).reduce((a, c) => a + c.close, 0) / 22;
  expect(Math.abs(m - 12450)).toBeLessThan(120);
});
test('change compares with an earlier day', () => expect(change(market(12000), 261).pct).toBeLessThan(-15));
