/** Gold loan maths. Fixed formulas only, no AI. Rules: RBI/2025-26/47, paras 17 to 20, 35, 40, 43, 46. */
export type Status = 'safe' | 'careful' | 'act';

/** `bankId` is the bank the owner chose to share this loan with. */
export interface Loan { bankId?: string;
  id: string;
  name: string;
  lender: string;
  grams: number;
  karat: number;
  /** Lump-sum loans: everything payable at the end, with interest. Otherwise: owed today. */
  due: number;
  /** Amount first borrowed. Sets the limit band for monthly loans. */
  taken?: number;
  bullet: boolean;
  business: boolean;
  /** Date the loan was taken, ISO. Empty means the borrower is not sure. */
  start: string;
  end: string;
}

/** `manual` is set when someone types a price in, and stops the live price replacing it. */
export interface Price { close: number; avg30: number; manual?: boolean }

export const NEW_RULES_FROM = '2026-04-01';
export const CAREFUL_CUSHION = 0.1;

/** RBI uses the lower of yesterday's close and the 30-day average. */
export const priceUsed = (p: Price) => Math.min(p.close, p.avg30);

export function limitFor(l: Pick<Loan, 'due' | 'taken' | 'bullet' | 'business' | 'start'>): number {
  // Business and farm loans follow the lender's policy; older or unknown dates get the stricter old cap.
  if (l.business || !l.start || l.start < NEW_RULES_FROM) return 0.75;
  const total = l.bullet ? l.due : l.taken || l.due;
  return total <= 250_000 ? 0.85 : total <= 500_000 ? 0.8 : 0.75;
}

export const goldValue = (grams: number, karat: number, price24: number) => (grams * karat * price24) / 24;
export const cashToPay = (due: number, value: number, limit: number) => Math.max(0, due - value * limit);
export const goldToAdd = (due: number, value: number, limit: number) => Math.max(0, due / limit - value);
export const warningPrice = (due: number, limit: number, grams: number, karat: number) =>
  due / (limit * ((grams * karat) / 24));

export interface Check {
  status: Status; price: number; value: number; limit: number; allowed: number;
  cash: number; gold: number; goldGrams: number; warnAt: number;
  /** How far the price can fall before the limit, 0.12 = 12%. Negative once past it. */
  cushion: number;
}

export function check(l: Loan, price: number): Check {
  const limit = limitFor(l);
  const value = goldValue(l.grams, l.karat, price);
  const warnAt = warningPrice(l.due, limit, l.grams, l.karat);
  const cushion = 1 - warnAt / price;
  const gold = goldToAdd(l.due, value, limit);
  return {
    status: cushion < 0 ? 'act' : cushion < CAREFUL_CUSHION ? 'careful' : 'safe',
    price, value, limit, allowed: value * limit,
    cash: cashToPay(l.due, value, limit), gold,
    goldGrams: gold / ((price * l.karat) / 24), warnAt, cushion,
  };
}

/** Beam angle, -1 (loan outweighs gold) to 1 (gold outweighs loan). Level exactly at the limit. */
export const tiltFor = (cushion: number) => Math.max(-1, Math.min(1, cushion / 0.24));

export interface Offer { amount: number; rate: number; months: number; fee: number }
export const totalBack = (o: Offer) => o.amount * (1 + ((o.rate / 100) * o.months) / 12) + o.fee;

export const monthsToPay = (amount: number, monthly: number) => (amount <= 0 ? 0 : monthly > 0 ? Math.ceil(amount / monthly) : Infinity);

/** Skips Saturdays and Sundays. Bank holidays would push the date later. */
export function addWorkingDays(iso: string, days: number): string {
  const d = new Date(iso + 'T00:00:00Z');
  while (days > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDay() % 6) days--;
  }
  return d.toISOString().slice(0, 10);
}
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
export const DELAY_PER_DAY = 5000;
export function lateReturn(repaid: string, returned: string) {
  const deadline = addWorkingDays(repaid, 7);
  const days = Math.max(0, daysBetween(deadline, returned));
  return { deadline, days, owed: days * DELAY_PER_DAY };
}
export const auctionResult = (sold: number, due: number, costs: number) => sold - due - costs;
export const minAuctionPrice = (value: number, failedTwice = false) => value * (failedTwice ? 0.85 : 0.9);
