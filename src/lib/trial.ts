import { useSyncExternalStore } from 'react';
import type { Loan } from './loan';
/** The example loan a visitor can change on the first screen. The gold price page carries on with the same numbers. */
export interface Trial { grams?: number; karat: number; due?: number }
let now: Trial = { grams: 9, karat: 22, due: 84500 };
const heard = new Set<() => void>();
export const setTrial = (x: Partial<Trial>) => { now = { ...now, ...x }; heard.forEach(f => f()); };
export const useTrial = () => useSyncExternalStore(f => { heard.add(f); return () => { heard.delete(f); }; }, () => now);
export const trialLoan = (x: Trial): Loan => ({ id: '', name: '', lender: '', grams: x.grams || 0.01, karat: x.karat, due: x.due || 1, bullet: true, business: false, start: '2026-04-01', end: '' });
