import { useEffect, useMemo, useRef, useState } from 'react';
import { fmtDate, rupees, useI18n } from '../lib/i18n';
import type { Candle } from '../lib/market';
import { calm } from '../lib/motion';

export interface Mark { time: string; price: number }
/** The price a bank would have used on each day: the lower of that day's close and the month's average. The last point is today's. */
export function bankYear(days: Candle[], today: number, date: string): Mark[] {
  const past = days.map((d, i) => { const m = days.slice(Math.max(0, i - 21), i + 1); return { time: d.time, price: Math.min(d.close, Math.round(m.reduce((a, x) => a + x.close, 0) / m.length)) }; }).slice(21);
  return [...past, { time: date, price: today }];
}

/** The real year of gold prices as a strip to drag through. Below the dashed line the gold no longer covers the loan. Plays itself once, then waits for a hand. */
export function Year({ marks, warnAt, at, onAt }: { marks: Mark[]; warnAt: number; at: number; onAt(i: number): void }) {
  const { t, lang } = useI18n(), end = marks.length - 1, box = useRef<HTMLDivElement>(null), stop = useRef(() => {}), move = useRef(onAt), [held, hold] = useState(false);
  move.current = onAt;
  const { line, lo, hi } = useMemo(() => {
    const p = marks.map(m => m.price), a = Math.min(...p), b = Math.max(...p), lo = a - (b - a) * 0.12, hi = b + (b - a) * 0.08;
    return { lo, hi, line: p.map((v, i) => `${i ? 'L' : 'M'}${((i / (p.length - 1)) * 1000).toFixed(1)} ${(100 - ((v - lo) / (hi - lo)) * 100).toFixed(2)}`).join('') };
  }, [marks]);
  const y = (v: number) => Math.min(100, Math.max(0, 100 - ((v - lo) / (hi - lo)) * 100)), cut = y(warnAt), i = Math.min(at, end), m = marks[i], x = (i / end) * 100;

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
    <div className="year">
      <div className="year-plot" ref={box} data-held={held} style={{ touchAction: 'pan-y' }}
        onPointerDown={e => { if (e.button) return; stop.current(); e.currentTarget.setPointerCapture(e.pointerId); hold(true); drag(e); }} onPointerMove={e => held && drag(e)} onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)}>
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
          <clipPath id="yr-over"><rect width="1000" height={cut} /></clipPath><clipPath id="yr-under"><rect y={cut} width="1000" height={100 - cut} /></clipPath>
          <path className="yr-area" d={`${line}V${cut}H0Z`} clipPath="url(#yr-under)" />
          <path className="yr-line" d={line} clipPath="url(#yr-over)" /><path className="yr-line yr-bad" d={line} clipPath="url(#yr-under)" />
          <path className="yr-limit" d={`M0 ${cut}H1000`} />
        </svg>
        <span className="year-limit" style={{ top: cut + '%' }}>{t('limitLine')} {rupees(warnAt)}</span>
        <div className="year-at" style={{ transform: `translateX(${x}%)` }} data-bad={m.price < warnAt}><i style={{ top: y(m.price) + '%' }} /></div>
        <input type="range" min={0} max={end} value={i} aria-label={t('beamDrag')} aria-valuetext={`${fmtDate(m.time, lang)}, ${rupees(m.price)}`} onChange={e => { stop.current(); onAt(+e.target.value); }} />
      </div>
      <div className="year-foot"><strong>{i === end ? t('todayPrice') : fmtDate(m.time, lang)}<b>{rupees(m.price)}</b></strong>
        {i === end ? <span>{t('beamDrag')}</span> : <button onClick={() => { stop.current(); onAt(end); }}>{t('beamToday')}</button>}</div>
    </div>
  );
}
