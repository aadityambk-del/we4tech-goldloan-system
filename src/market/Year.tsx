import { useEffect, useMemo, useRef, useState } from 'react';
import { fmtDate, rupees, useI18n } from '../lib/i18n';
import type { Candle } from '../lib/market';
import { check, type Loan } from '../lib/loan';
import { calm } from '../lib/motion';
import { Card } from './Cards';

export interface Mark { time: string; price: number }
/** The price a bank would have used on each day: the lower of that day's close and the month's average. The last point is today's. */
export function bankYear(days: Candle[], today: number, date: string): Mark[] {
  const past = days.map((d, i) => { const m = days.slice(Math.max(0, i - 21), i + 1); return { time: d.time, price: Math.min(d.close, Math.round(m.reduce((a, x) => a + x.close, 0) / m.length)) }; }).slice(21);
  return [...past, { time: date, price: today }];
}

/** The real year of gold prices as a copper card to drag through. Below the yellow line the gold no longer covers the loan. Plays itself once, then waits for a hand. */
export function Year({ marks, loan, at, onAt }: { marks: Mark[]; loan: Loan; at: number; onAt(i: number): void }) {
  const { t, lang } = useI18n(), end = marks.length - 1, box = useRef<HTMLDivElement>(null), stop = useRef(() => {}), move = useRef(onAt), [held, hold] = useState(false);
  move.current = onAt;
  const best = useMemo(() => marks.reduce((a, m, i) => (m.price > marks[a].price ? i : a), 0), [marks]), warnAt = check(loan, marks[0].price).warnAt;
  const { line, lo, hi } = useMemo(() => {
    const p = marks.map(m => m.price), a = Math.min(...p), b = Math.max(...p), lo = a - (b - a) * 0.12, hi = b + (b - a) * 0.08;
    return { lo, hi, line: p.map((v, i) => `${i ? 'L' : 'M'}${((i / (p.length - 1)) * 1000).toFixed(1)} ${(100 - ((v - lo) / (hi - lo)) * 100).toFixed(2)}`).join('') };
  }, [marks]);
  const y = (v: number) => Math.min(100, Math.max(0, 100 - ((v - lo) / (hi - lo)) * 100)), cut = y(warnAt), i = Math.min(at, end), m = marks[i], x = (i / end) * 100, fall = m.price / marks[best].price - 1, lost = check(loan, marks[best].price).allowed - check(loan, m.price).allowed;
  const pct = `${fall < 0 ? '−' : ''}${Math.abs(fall * 100).toFixed(1)}%`;
  const months = useMemo(() => marks.flatMap((d, n) => (n > 8 && n < end - 8 && d.time.slice(0, 7) !== marks[n - 1].time.slice(0, 7) && +d.time.slice(5, 7) % 2 === 0 ? [{ n, name: new Date(d.time + 'T00:00:00').toLocaleDateString(lang + '-IN', { month: 'short' }) }] : [])), [marks, lang, end]);

  useEffect(() => {
    if (calm() || document.hidden) return;
    const from = Math.round(end * 0.12); let id = 0, t0 = 0;
    const tick = (now: number) => { t0 ||= now; const k = Math.min(1, Math.max(0, (now - t0 - 500) / 3400)), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; move.current(Math.round(from + (end - from) * e)); if (k < 1) id = requestAnimationFrame(tick); };
    move.current(from); id = requestAnimationFrame(tick);
    stop.current = () => cancelAnimationFrame(id);
    return () => cancelAnimationFrame(id);
  }, [end]);

  const drag = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); onAt(Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * end)); };
  return (
    <Card title={t('fallT')} className="year">
      <p className="card-num">{pct}</p><p className="card-say">{i === best ? t('fallTop') : t('fallX', { amt: rupees(lost), date: fmtDate(marks[best].time, lang) })}</p>
      <div className="hot"><div className="hot-key"><span><i />{t('beamGold')}</span><span><i className="key-sun" />{t('loanSide')}</span></div>
      <div className="year-plot" ref={box} data-held={held} style={{ touchAction: 'pan-y' }}
        onPointerDown={e => { if (e.button) return; stop.current(); e.currentTarget.setPointerCapture(e.pointerId); hold(true); drag(e); }} onPointerMove={e => held && drag(e)} onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)}>
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><pattern id="yr-lines" width="7" height="2.4" patternUnits="userSpaceOnUse"><path className="yr-hatch" d="M-1 -0.34 8 2.74M-1 -2.74 8 0.34M-1 2.06 8 5.14" /></pattern></defs>
          <path className="yr-area" d={`${line}V100H0Z`} />
          <path className="yr-line" d={line} />
          <path className="yr-limit" d={`M0 ${cut}H1000`} />
        </svg>
        <span className="year-limit" style={{ top: cut + '%' }}>{t('limitLine')} {rupees(warnAt)}</span>
        {months.map(k => <span key={k.n} className="year-month" style={{ left: (k.n / end) * 100 + '%' }}>{k.name}</span>)}
        <div className="year-at" style={{ transform: `translateX(${x}%)` }} data-bad={m.price < warnAt}><i style={{ top: y(m.price) + '%' }} /><b data-side={x > 50 ? 'l' : 'r'} style={{ top: y(m.price) + '%' }}>{pct}</b></div>
        <input type="range" min={0} max={end} value={i} aria-label={t('beamDrag')} aria-valuetext={`${fmtDate(m.time, lang)}, ${rupees(m.price)}`} onChange={e => { stop.current(); onAt(+e.target.value); }} />
      </div>
      </div><div className="year-foot"><strong>{i === end ? t('todayPrice') : fmtDate(m.time, lang)}<b>{rupees(m.price)}</b></strong>
        {i === end ? <span>{t('beamDrag')}</span> : <button onClick={() => { stop.current(); onAt(end); }}>{t('beamToday')}</button>}</div>
    </Card>
  );
}
