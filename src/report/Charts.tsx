import { useRef, useState, type PointerEvent } from 'react';
import { fmtDate, rupees } from '../lib/i18n';
import type { ReportData } from './data';

const W = 760, H = 270, L = 8, R = 84, T = 26, B = 28;
const short = (v: number) => '₹' + (v >= 1e5 ? +(v / 1e5).toFixed(2) + 'L' : v / 1e3 + 'K');
/** What the gold could cover on each day against the amount payable. Drawn as SVG so it stays sharp on paper. Point at it to read any day. */
export function CoverChart({ r }: { r: ReportData }) {
  const box = useRef<SVGSVGElement>(null), [on, setOn] = useState<number | null>(null), d = r.history, n = d.length - 1, due = r.loan.due;
  const all = [...d.map(x => x.cover), due], lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.12 || 1, y0 = lo - pad, y1 = hi + pad;
  const X = (i: number) => L + (i / n) * (W - L - R), Y = (v: number) => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);
  const from = r.loan.start ? Math.max(0, d.findIndex(x => x.time >= r.loan.start)) : 0;
  const line = d.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(x.cover).toFixed(1)}`).join('');
  const step = [1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5, 5e5, 1e6].find(s => (y1 - y0) / s <= 5) ?? 2e6, ticks: number[] = []; for (let v = Math.ceil(y0 / step) * step; v <= y1; v += step) ticks.push(v);
  const move = (e: PointerEvent) => { const b = box.current!.getBoundingClientRect(); setOn(Math.round(Math.min(1, Math.max(0, (((e.clientX - b.left) / b.width) * W - L) / (W - L - R))) * n)); };
  const i = on ?? n, x = X(i);
  return (
    <figure className="rep-chart">
      <figcaption><span><i className="key-gold" />Loan limit <b>{rupees(d[i].cover)}</b></span><span><i />Amount payable <b>{rupees(due)}</b></span><time>{fmtDate(d[i].time, 'en')}</time></figcaption>
      <svg ref={box} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Loan limit over the year: from ${rupees(d[0].cover)} to ${rupees(d[n].cover)}, against ${rupees(due)} payable.`} onPointerMove={move} onPointerLeave={() => setOn(null)}>
        {ticks.map(v => <g key={v}><line className="g" x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} /><text x={W - R + 8} y={Y(v) + 4}>{short(v)}</text></g>)}
        {d.map((v, k) => k && v.time.slice(0, 7) !== d[k - 1].time.slice(0, 7) && +v.time.slice(5, 7) % 2 ? <text key={k} x={X(k)} y={H - 8} textAnchor="middle">{new Date(v.time + 'T00:00').toLocaleDateString('en-IN', { month: 'short' })}</text> : null)}
        <path className="area" d={`${line}L${X(n)} ${H - B}L${X(0)} ${H - B}Z`} />
        <line className="due" x1={X(from)} x2={X(n)} y1={Y(due)} y2={Y(due)} />
        {r.loan.start && from > 0 && <g><line className="mark" x1={X(from)} x2={X(from)} y1={T - 8} y2={H - B} /><text className="strong" x={X(from) + 6} y={T}>Loan taken</text></g>}
        <path className="cover" d={line} pathLength={1} />
        {on !== null && <line className="mark" x1={x} x2={x} y1={T - 8} y2={H - B} />}
        <circle cx={x} cy={Y(d[i].cover)} r={5} />
      </svg>
    </figure>
  );
}
/** Loan to value after each fall, against the permitted ceiling. */
export function StressTable({ r }: { r: ReportData }) {
  const top = Math.max(1, ...r.stress.map(s => s.ltv)) * 1.04;
  return (
    <table className="rep-table"><thead><tr><th>Fall in gold price</th><th className="n">Price, 24K a gram</th><th className="n">Collateral value</th><th>Loan to value (mark: {Math.round(r.c.limit * 100)}% ceiling)</th><th className="n">Shortfall</th></tr></thead>
      <tbody>{r.stress.map(({ d, k, ltv }) => <tr key={d} data-status={k.status}><td>{d ? `${d}%` : 'Today'}</td><td className="n">{rupees(k.price)}</td><td className="n">{rupees(k.value)}</td>
        <td><div className="ltv"><span><i style={{ transform: `scaleX(${ltv / top})` }} /><u style={{ left: `${(r.c.limit / top) * 100}%` }} /></span><b>{(ltv * 100).toFixed(1)}%</b></div></td><td className="n"><b>{k.cash ? rupees(k.cash) : 'None'}</b></td></tr>)}</tbody></table>
  );
}
