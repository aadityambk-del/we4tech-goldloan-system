import { useMemo, useSyncExternalStore } from 'react';
import saved from '../data/gold.json';
import type { Candle } from './market';
import { getState, update, useStore } from './store';

/** World gold price in rupees per troy ounce, one per weekday. `npm run prices` refreshes the saved year. */
type Day = [date: string, perOunce: number];
const OUNCE = 31.1034768, KEY = 'taraju.gold';
export const LIVE_URL = 'https://api.gold-api.com/price/XAU/INR';
export const dayUrl = (d: string) => `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${d}/v1/currencies/xau.min.json`;

/** India's import duty. It rose from 6% to 15% on 13 May 2026. Change it here if the government does. */
export const dutyOn = (day: string) => (day >= '2026-05-13' ? 0.15 : 0.06);
/** Rupees for one gram of 24K, with duty and without GST. */
export const perGram = (perOunce: number, day: string) => Math.round((perOunce / OUNCE) * (1 + dutyOn(day)));
export const indiaDay = (ms: number) => new Date(ms + 5.5 * 36e5).toISOString().slice(0, 10);
const weekday = (d: string) => new Date(d).getUTCDay() % 6 !== 0;

/** The two prices RBI's rule compares: the last finished day, and the average of the last 30 days. */
export function bankPrice(days: Day[], today: string) {
  const done = days.filter(d => d[0] < today), from = indiaDay(Date.parse(today) - 30 * 864e5), month = done.filter(d => d[0] >= from), use = month.length ? month : done.slice(-1);
  return { close: perGram(done.at(-1)![1], done.at(-1)![0]), avg30: Math.round(use.reduce((a, d) => a + perGram(d[1], d[0]), 0) / use.length) };
}
/** Daily bars. Only one price a day is known, so each bar runs from the day before to that day. */
export const candles = (days: Day[]): Candle[] => days.map((d, i) => {
  const close = perGram(d[1], d[0]), open = i ? perGram(days[i - 1][1], days[i - 1][0]) : close;
  return { time: d[0], open, close, high: Math.max(open, close), low: Math.min(open, close) };
});

export interface Feed { days: Day[]; live: { price: number; at: number } | null }
const good = (d: unknown): d is Day => Array.isArray(d) && /^\d{4}-\d\d-\d\d$/.test(d[0]) && d[1] > 0;
let feed: Feed = { days: merge(saved as Day[], stored()), live: null };
const subs = new Set<() => void>();
function stored(): Day[] { try { return (JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown[]).filter(good); } catch { return []; } }
function merge(a: Day[], b: Day[]): Day[] { return [...new Map([...a, ...b])].sort((x, y) => (x[0] < y[0] ? -1 : 1)).slice(-270); }
const set = (f: Partial<Feed>) => { feed = { ...feed, ...f }; subs.forEach(s => s()); };

function sync() {
  const p = getState().price, n = bankPrice(feed.days, indiaDay(Date.now()));
  if (!p.manual && (p.close !== n.close || p.avg30 !== n.avg30)) update(() => ({ price: n }));
}
export function goLive() { update(s => ({ price: { ...s.price, manual: false } })); sync(); }

const json = async (url: string) => { const r = await fetch(url, { signal: AbortSignal.timeout(10_000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
async function live() {
  try {
    const j = await json(LIVE_URL), at = Date.parse(j.updatedAt);
    // A wrong or old answer is worse than none.
    if (!(j.price > 0) || !(Date.now() - at < 4 * 864e5)) throw new Error('old');
    set({ live: { price: perGram(j.price, indiaDay(at)), at } });
  } catch { if (feed.live && Date.now() - feed.live.at > 15 * 6e4) set({ live: null }); }
}
/** Fetches the weekdays between the last saved day and yesterday. */
async function topUp() {
  const today = indiaDay(Date.now()), miss: string[] = [];
  for (let t = Date.parse(feed.days.at(-1)![0]) + 864e5; indiaDay(t) < today && miss.length < 60; t += 864e5) if (weekday(indiaDay(t))) miss.push(indiaDay(t));
  const got = (await Promise.all(miss.map(d => json(dayUrl(d)).then(j => [d, Math.round(j.xau.inr)] as Day, () => null)))).filter(good);
  if (got.length) { const days = merge(feed.days, got); try { localStorage.setItem(KEY, JSON.stringify(days.filter(d => d[0] > saved.at(-1)![0]))); } catch { /* full: fetch again next time */ } set({ days }); }
  sync();
}
export function startPrices() {
  sync(); void live(); void topUp(); let day = indiaDay(Date.now());
  const tick = () => { if (document.hidden) return; void live(); const d = indiaDay(Date.now()); if (d !== day) { day = d; void topUp(); } };
  setInterval(tick, 60_000); document.addEventListener('visibilitychange', tick); addEventListener('online', () => { void live(); void topUp(); });
}
const useFeed = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => feed);

export type Source = 'live' | 'saved' | 'own';
/** Everything the price screens show. `days` only changes when a new day arrives, `now` changes every minute. */
export function useMarket() {
  const f = useFeed(), own = useStore().price, today = indiaDay(Date.now());
  const days = useMemo(() => candles(f.days.filter(d => d[0] < today)).slice(-262), [f.days, today]), last = days.at(-1)!;
  const source: Source = own.manual ? 'own' : f.live ? 'live' : 'saved', price = own.manual ? own.close : f.live?.price ?? last.close, at = f.live?.at;
  const now = useMemo<Candle | null>(() => {
    const time = source === 'live' ? indiaDay(at!) : today;
    return source === 'saved' || !weekday(time) || time <= last.time ? null : { time, open: last.close, close: price, high: Math.max(last.close, price), low: Math.min(last.close, price) };
  }, [source, price, at, today, last]);
  return { days, now, all: useMemo(() => (now ? [...days, now] : days), [days, now]), price, source, at: at ?? null, last: last.time };
}
export const readFeed = () => feed;
