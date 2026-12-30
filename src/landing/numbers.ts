import { check, daysBetween, type Loan } from '../lib/loan';
import days0 from '../data/story.json';
import { candles } from '../lib/prices';

/** The landing story, worked out by the same loan maths the app uses, on real gold prices from August to December 2026. */
export const LOAN: Loan = { id: 'story', name: '', lender: '', grams: 9, karat: 22, due: 95000, bullet: true, business: false, start: '2026-08-17', end: '' };
export const PAY = 4000;
const days = candles(days0 as [string, number][]);
/** Working days after the warning on which the borrower pays. */
const PAYS = [4, 16, 28];
export const story = (() => {
  const k = days.map(d => check(LOAN, d.close)), cover = k.map(c => c.allowed);
  const warn = k.findIndex(c => c.status !== 'safe'), cross = k.findIndex(c => c.status === 'act');
  const pays = PAYS.map(n => warn + n);
  const saved = days.map((_, i) => LOAN.due - PAY * pays.filter(p => p <= i).length);
  return { n: days.length, time: days.map(d => d.time), price: days.map(d => d.close), cover, warn, cross, pays, saved, early: daysBetween(days[warn].time, days[cross].time), ask: k[k.length - 1].cash };
})();
