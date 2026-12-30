/** Sample daily gold prices for one year, rupees per gram of 24K. Made up, repeatable, and shaped like a year with an early peak. */
export interface Candle { time: string; open: number; high: number; low: number; close: number }
export const RANGES = { '1M': 22, '3M': 65, '6M': 130, '1Y': 262 } as const;
export type Range = keyof typeof RANGES;
const DAYS = 262, LAST = Date.UTC(2026, 11, 30);
// [share of the year, multiple of the last close]
const ANCHORS = [[0, 1.27], [0.085, 1.385], [0.15, 1.3], [0.24, 1.335], [0.36, 1.235], [0.47, 1.26], [0.6, 1.165], [0.7, 1.185], [0.82, 1.09], [0.915, 1.075], [1, 1]];

const SHAPE: Candle[] = (() => {
  let seed = 20261; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, bell = () => rnd() + rnd() + rnd() - 1.5;
  const days: string[] = [];
  for (let d = LAST; days.length < DAYS; d -= 864e5) if (new Date(d).getUTCDay() % 6) days.unshift(new Date(d).toISOString().slice(0, 10));
  let drift = 0, prev = 0;
  return days.map((time, i) => {
    const p = i / (DAYS - 1), k = Math.max(1, ANCHORS.findIndex(a => a[0] >= p)), [x0, y0] = ANCHORS[k - 1], [x1, y1] = ANCHORS[k], f = (p - x0) / (x1 - x0);
    drift = drift * 0.86 + bell() * 0.0085;
    const close = y0 + (y1 - y0) * f + drift * Math.min(1, Math.sin(Math.PI * f) * 1.6), open = i ? prev + bell() * 0.002 : close * 0.996;
    prev = close;
    return { time, open, close, high: Math.max(open, close) + rnd() * 0.006, low: Math.min(open, close) - rnd() * 0.006 };
  });
})();
export const market = (close: number): Candle[] => SHAPE.map(c => ({ time: c.time, open: c.open * close, high: c.high * close, low: c.low * close, close: c.close * close }));
export const change = (data: Candle[], back: number) => { const a = data[Math.max(0, data.length - 1 - back)].close, b = data[data.length - 1].close; return { abs: b - a, pct: (b / a - 1) * 100 }; };
