import { expect, test } from 'vitest';
import type { State } from '../lib/store';
import { market } from '../lib/market';
import { buildReport as build } from './data';
const buildReport = (a: State, l: Parameters<typeof build>[1], at: Date) => build(a, l, at, market(12000));
const loan = { id: 'a', name: 'Sunita', lender: 'Sample Bank', grams: 9, karat: 22, due: 88000, bullet: true, business: false, start: '2026-05-04', end: '2027-04-30' };
const s = { price: { close: 12000, avg30: 12450 }, loans: [loan], active: 'a', family: { name: '', phone: '' }, payments: [{ id: 'p', loanId: 'a', date: '2026-11-02', amount: 2500 }, { id: 'q', loanId: 'b', date: '2026-11-02', amount: 9 }], items: [{ id: 'i', loanId: 'a', name: 'Ring', grams: 4 }], notices: [], plans: [], complaints: [] } as State;
test('the report agrees with the loan maths', () => {
  const r = buildReport(s, loan, new Date(2026, 11, 30, 9, 5));
  expect(r.c.value).toBeCloseTo(99000); expect(r.c.allowed).toBeCloseTo(84150); expect(r.c.cash).toBeCloseTo(3850); expect(r.ltv).toBeCloseTo(0.8889, 4); expect(r.pure).toBeCloseTo(8.25);
  expect(r.daysLeft).toBe(121); expect(r.paid).toBe(2500); expect(r.itemsDiffer).toBe(true); expect(r.floor).toBeCloseTo(89100);
  expect(r.toMargin).toBeCloseTo(88000 - 75735); expect(r.stress[0].k.cash).toBeCloseTo(r.c.cash); expect(r.number).toMatch(/^TJ-20261230-0905-[0-9A-Z]{4}$/);
});
test('limit and shortfall add up to the loan in whole rupees', () => {
  const r = buildReport({ ...s, price: { close: 10200, avg30: 11000 } }, { ...loan, due: 75000 }, new Date()); expect(r.c.allowed + r.c.cash).toBe(75000);
});
test('changing a figure changes the report number', () => {
  const at = new Date(2026, 11, 30, 9, 5); expect(buildReport(s, { ...loan, due: 88001 }, at).number).not.toBe(buildReport(s, loan, at).number);
});
