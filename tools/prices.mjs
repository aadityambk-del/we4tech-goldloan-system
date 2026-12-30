// Saves one year of real daily gold prices (rupees per troy ounce, no duty) to src/data/gold.json. Run: npm run prices
import { readFileSync, writeFileSync } from 'node:fs';
const FILE = new URL('../src/data/gold.json', import.meta.url), have = (() => { try { return JSON.parse(readFileSync(FILE, 'utf8')); } catch { return []; } })();
const known = new Map(have), days = [], end = Date.now(); for (let d = end - 372 * 864e5; d <= end; d += 864e5) { const t = new Date(d); if (t.getUTCDay() % 6) days.push(t.toISOString().slice(0, 10)); }
const miss = days.filter(d => !known.has(d)), bad = [];
const get = async d => { for (const u of [`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${d}/v1/currencies/xau.min.json`, `https://${d}.currency-api.pages.dev/v1/currencies/xau.min.json`]) { try { const r = await fetch(u, { signal: AbortSignal.timeout(12000) }); if (r.ok) { const j = await r.json(); if (j.date === d && j.xau.inr > 0) return known.set(d, Math.round(j.xau.inr)); } } catch { /* try the next copy */ } } bad.push(d); };
await Promise.all(Array.from({ length: 12 }, async () => { while (miss.length) await get(miss.pop()); }));
const out = days.filter(d => known.has(d)).map(d => [d, known.get(d)]); writeFileSync(FILE, JSON.stringify(out) + '\n');
console.log(out.length, 'days', out[0], out.at(-1), 'missing', bad.join(' ') || 'none');
