import { describe, expect, it } from 'vitest';
import * as L from './loan';
const loan: L.Loan = { id: 'x', name: '', lender: '', grams: 9, karat: 22, due: 75000, bullet: true, business: false, start: '2026-05-01', end: '' };
describe('loan maths', () => {
  it('matches the reference example', () => {
    expect(L.cashToPay(75000, 65000, 0.85)).toBeCloseTo(19750);
    expect(Math.round(L.goldToAdd(75000, 65000, 0.85))).toBe(23235);
  });
  it('uses the lower price', () => expect(L.priceUsed({ close: 12000, avg30: 11800 })).toBe(11800));
  it('picks the RBI band at its edges', () => {
    const at = (due: number) => L.limitFor({ ...loan, due });
    expect([at(250000), at(250001), at(500000), at(500001)]).toEqual([0.85, 0.8, 0.8, 0.75]);
  });
  it('is stricter for old, undated and business loans', () => {
    expect(L.limitFor({ ...loan, start: '2026-03-31' })).toBe(0.75);
    expect(L.limitFor({ ...loan, start: '' })).toBe(0.75);
    expect(L.limitFor({ ...loan, business: true })).toBe(0.75);
  });
  it('is exactly at the limit at the warning price', () => {
    const w = L.check(loan, 12000).warnAt;
    expect(L.check(loan, w).cash).toBeCloseTo(0);
    expect(L.check(loan, w - 1).status).toBe('act');
  });
  it('moves safe, careful, act as gold falls', () =>
    expect([12000, 11200, 9600].map(p => L.check(loan, p).status)).toEqual(['safe', 'careful', 'act']));
  it('compares offers by total paid back', () =>
    expect(L.totalBack({ amount: 100000, rate: 12, months: 12, fee: 500 })).toBeCloseTo(112500));
  it('counts working days and late days', () => {
    expect(L.addWorkingDays('2026-12-04', 7)).toBe('2026-12-15');
    expect(L.lateReturn('2026-12-04', '2026-12-18')).toEqual({ deadline: '2026-12-15', days: 3, owed: 15000 });
  });
});
