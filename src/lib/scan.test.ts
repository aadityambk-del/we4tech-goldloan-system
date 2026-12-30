import { expect, it } from 'vitest';
import { parse } from './scan';
it('reads a slip and prefers the total payable over the loan amount', () =>
  expect(parse('Gross weight: 10 gm\nNet weight: 9.00 gm\nPurity: 22 K\nLoan amount: Rs 68,000\nInterest: 10.30 % a year\nTotal payable at end: Rs 75,000\nLoan date: 04/05/2026\nMaturity date: 30 Apr 2027'))
    .toEqual({ grams: 9, karat: 22, amount: 75000, rate: 10.3, start: '2026-05-04', end: '2027-04-30' }));
it('invents nothing from unreadable text', () => expect(parse('@@ ~~ blurry')).toEqual({}));
