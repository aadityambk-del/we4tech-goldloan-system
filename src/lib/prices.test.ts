import { expect, test } from 'vitest';
import saved from '../data/gold.json';
import { bankPrice, candles, indiaDay, perGram } from './prices';
test('an ounce becomes a gram with the duty of that day', () => { expect(perGram(311034.768, '2026-12-30')).toBe(11500); expect(perGram(311034.768, '2026-05-12')).toBe(10600); });
test('the bank price ignores today and averages 30 days', () => {
  const o = (g: number) => (g / 1.15) * 31.1034768;
  expect(bankPrice([['2026-10-01', o(9000)], ['2026-12-28', o(12000)], ['2026-12-29', o(12200)], ['2026-12-30', o(5000)]], '2026-12-30')).toEqual({ close: 12200, avg30: 12100 });
});
test('the day changes at midnight in India', () => { expect(indiaDay(Date.parse('2026-12-30T18:29:00Z'))).toBe('2026-12-30'); expect(indiaDay(Date.parse('2026-12-30T18:31:00Z'))).toBe('2026-12-31'); });
test('the saved year is ordered, complete and sensible', () => {
  const c = candles(saved as [string, number][]); expect(c.length).toBeGreaterThan(255); expect(c.every((x, i) => !i || x.time > c[i - 1].time)).toBe(true); expect(c.every(x => x.close > 5000 && x.close < 40000)).toBe(true);
});
