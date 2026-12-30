import { CAREFUL_CUSHION, check, daysBetween, minAuctionPrice, priceUsed, type Check, type Loan } from '../lib/loan';
import type { Candle } from '../lib/market';
import type { State } from '../lib/store';

/** Four letters worked out from the figures, so a copy with changed numbers no longer matches its report number. */
function seal(parts: (string | number)[]): string {
  let h = 2166136261; for (const c of parts.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h.toString(36).toUpperCase().padStart(4, '0').slice(-4);
}
const two = (n: number) => String(n).padStart(2, '0');
/** Everything the report prints, fixed at the moment it is made. */
export function buildReport(s: State, loan: Loan, at: Date, days: Candle[]) {
  // Whole rupees that add up: the limit rounds down and what is owed rounds up.
  const whole = (k: Check): Check => ({ ...k, allowed: Math.floor(k.allowed + 1e-6), cash: Math.ceil(k.cash - 1e-6) });
  const price = priceUsed(s.price), c = whole(check(loan, price)), mine = <T extends { loanId: string }>(x: T[]) => x.filter(y => y.loanId === loan.id);
  const day = `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
  const items = mine(s.items), itemGrams = Math.round(items.reduce((a, i) => a + i.grams, 0) * 100) / 100;
  return {
    loan, c, prices: s.price, at,
    number: `TJ-${day.replace(/-/g, '')}-${two(at.getHours())}${two(at.getMinutes())}-${seal([loan.id, loan.name, loan.grams, loan.karat, loan.due, loan.start, loan.end, price, at.getTime()])}`,
    day, pure: (loan.grams * loan.karat) / 24, ltv: loan.due / c.value, daysLeft: loan.end ? daysBetween(day, loan.end) : null,
    /** Paying this brings back a 10% margin against a price fall. */
    toMargin: Math.max(0, loan.due - c.allowed * (1 - CAREFUL_CUSHION)),
    floor: minAuctionPrice(c.value),
    stress: [0, 5, 10, 15, 20, 25].map(d => { const k = whole(check(loan, price * (1 - d / 100))); return { d, k, ltv: loan.due / k.value }; }),
    history: days.map(x => ({ time: x.time, cover: Math.floor(check(loan, x.close).allowed) })),
    items, itemGrams, itemsDiffer: items.length > 0 && Math.abs(itemGrams - loan.grams) > 0.05,
    payments: mine(s.payments), paid: mine(s.payments).reduce((a, p) => a + p.amount, 0), plan: mine(s.plans).at(-1), notices: mine(s.notices),
  };
}
export type ReportData = ReturnType<typeof buildReport>;
