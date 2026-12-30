import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { fmtDate, rupees, useI18n } from '../lib/i18n';
import { check, type Loan, type Status } from '../lib/loan';
import { calm, useGlide } from '../lib/motion';
import type { Mark } from './Year';

export function Card({ title, tools, className = '', children }: { title: string; tools?: ReactNode; className?: string; children: ReactNode }) {
  return <section className={'card ' + className}><div className="card-head"><h2>{title}</h2>{tools}</div>{children}</section>;
}

/** Three quarters of a circle, starting on the left and ending at the bottom. */
const arc = (r: number) => `M${150 - r} 130A${r} ${r} 0 1 1 150 ${130 + r}`;
function Ring({ r, v, kind }: { r: number; v: number; kind: string }) {
  const k = useGlide(Math.max(0.02, Math.min(1, v)), 800);
  return <><path className="ring-bed" d={arc(r)} /><path className={'ring ring-' + kind} d={arc(r)} pathLength={1} strokeDasharray={`${k} 2`} /></>;
}
/** How the loan stands, as three rings: how much of the limit is used, the price against the year's best, and how much of the year the loan was safe. */
export function Rings({ marks, at, loan }: { marks: Mark[]; at: number; loan: Loan }) {
  const { t } = useI18n(), c = check(loan, marks[at].price), high = useMemo(() => Math.max(...marks.map(m => m.price)), [marks]);
  const safe = useMemo(() => marks.filter(m => check(loan, m.price).status === 'safe').length / marks.length, [marks, loan.grams, loan.karat, loan.due]);
  // The rings sweep into place the first time they come into view.
  const dial = useRef<SVGSVGElement>(null), [seen, see] = useState(calm);
  useEffect(() => {
    if (seen || !dial.current) return;
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) see(true); }, { threshold: 0.45 });
    o.observe(dial.current); return () => o.disconnect();
  }, [seen]);
  const rows = [['hot', t('ringUsed'), loan.due / c.allowed], ['sun', t('ringPrice'), marks[at].price / high], ['bar', t('ringSafe'), safe]] as const;
  return (
    <Card title={t('ringT')} className="rings">
      <p className="card-num">{c.cushion < 0 ? '−' : ''}{Math.abs(Math.round(c.cushion * 100))}%<small>{t(c.cushion < 0 ? 'ringOver' : 'oRoom')}</small></p>
      <svg ref={dial} viewBox="0 0 300 250" aria-hidden="true">
        <defs><pattern id="ring-lines" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="2.6" height="5" /></pattern></defs>
        {rows.map(([k, , v], i) => <Ring key={k} kind={k} v={seen ? v : 0} r={110 - i * 28} />)}
      </svg>
      <dl>{rows.map(([k, name, v]) => <div key={k}><dt><i className={'key-' + k} />{name}</dt><dd>{Math.round(v * 100)}%</dd></div>)}</dl>
    </Card>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');
/** One month of real prices. Each day is coloured by what that day's price meant for this loan. Press a day to weigh the loan on it. */
export function Days({ marks, at, loan, onAt }: { marks: Mark[]; at: number; loan: Loan; onAt(i: number): void }) {
  const { t, lang } = useI18n(), m = marks[at], [y, mo] = m.time.split('-').map(Number), first = marks[0].time.slice(0, 7), last = marks.at(-1)!.time.slice(0, 7), now = m.time.slice(0, 7);
  const byDay = useMemo(() => new Map(marks.map((x, i) => [x.time, i])), [marks]), lead = (new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 6) % 7, size = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const cells = Array.from({ length: size }, (_, d) => { const i = byDay.get(`${now}-${pad(d + 1)}`); return { d: d + 1, i, s: i === undefined ? undefined : check(loan, marks[i].price).status }; });
  const count = (s: Status) => cells.filter(c => c.s === s).length, before = marks[marks.findIndex(x => x.time.startsWith(now))].price, move = (m.price / before - 1) * 100;
  const go = (by: number) => { const k = new Date(Date.UTC(y, mo - 1 + by, 1)).toISOString().slice(0, 7); const hits = marks.flatMap((x, i) => (x.time.startsWith(k) ? [i] : [])); if (hits.length) onAt(hits.at(-1)!); };
  const week = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2024, 0, 1 + i)).toLocaleDateString(lang + '-IN', { weekday: 'narrow', timeZone: 'UTC' }));
  return (
    <Card title={t('dayT')} className="days" tools={<div className="days-nav"><button aria-label={t('dayPrev')} disabled={now === first} onClick={() => go(-1)}><CaretLeft weight="bold" /></button><span>{new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString(lang + '-IN-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</span><button aria-label={t('dayNext')} disabled={now === last} onClick={() => go(1)}><CaretRight weight="bold" /></button></div>}>
      <p className="card-num">{rupees(m.price)}{Math.abs(move) >= 0.005 && <b className="pill" data-up={move >= 0}>{new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString(lang + '-IN', { month: 'short', timeZone: 'UTC' })} {move < 0 ? '−' : '+'}{Math.abs(move).toFixed(2)}%</b>}</p>
      <p className="card-say">{count('act') + count('careful') ? t('daySay', { a: count('act'), c: count('careful') }) : t('dayClear')}</p>
      <div className="days-grid">
        {week.map((w, i) => <span key={i} className="days-week" aria-hidden="true">{w}</span>)}
        {cells.map(c => c.i === undefined ? <span key={c.d} style={c.d === 1 ? { gridColumnStart: lead + 1 } : undefined}>{c.d}</span>
          : <button key={c.d} style={c.d === 1 ? { gridColumnStart: lead + 1 } : undefined} data-s={c.s} aria-pressed={c.i === at} aria-label={`${fmtDate(marks[c.i].time, lang)}, ${rupees(marks[c.i].price)}, ${t(c.s!)}`} onClick={() => onAt(c.i!)}>{c.d}</button>)}
      </div>
      <p className="book-key"><span><i data-s="safe" />{t('safe')}</span><span><i data-s="careful" />{t('careful')}</span><span><i data-s="act" />{t('act')}</span></p>
    </Card>
  );
}
