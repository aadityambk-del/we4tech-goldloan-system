import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../lib/i18n';
import type { Status } from '../lib/loan';

/** One loan: how far gold can fall before it passes its limit, 0.12 = 12%. */
export interface Mark { id: string; cushion: number }
const LO = -7, HI = 37, at = (pct: number) => (Math.min(HI - 1, Math.max(LO + 1, pct)) - LO) / (HI - LO);
export const statusAt = (cushion: number, drop: number): Status => { const left = 1 - (1 - cushion) / (1 - drop / 100); return left < 0 ? 'act' : left < 0.1 ? 'careful' : 'safe'; };

/** A whole loan book on one axis. Each mark is a loan, standing where the gold price would take it past its limit. */
export function Book({ marks, drop, set, id, height = 210, small }: { marks: Mark[]; drop: number; set?: (n: number) => void; id?: string; height?: number; small?: boolean }) {
  const { t } = useI18n(), box = useRef<HTMLDivElement>(null), [w, setW] = useState(0);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width))); o.observe(box.current!); return () => o.disconnect(); }, []);
  // Marks that would overlap are stacked.
  const dots = useMemo(() => {
    if (!w) return { r: 0, list: [] as { id: string; c: number; x: number; y: number }[] };
    const size = (r: number) => { const col = new Map<number, number>(); return marks.map(m => { const n = Math.round((at(m.cushion * 100) * w) / (r * 2 + 1.5)), k = col.get(n) ?? 0; col.set(n, k + 1); return { id: m.id, c: m.cushion, x: Math.min(w - r, Math.max(r, n * (r * 2 + 1.5))), k }; }); };
    let r = small ? 4 : 8, list = size(r); while (r > 1.6 && Math.max(...list.map(d => d.k)) * (r * 2 + 1.5) > height - r * 2 - 4) { r -= 0.4; list = size(r); }
    return { r, list: list.map(d => ({ id: d.id, c: d.c, x: d.x, y: height - r - 1 - d.k * (r * 2 + 1.5) })) };
  }, [marks, w, height, small]);
  const hit = marks.filter(m => statusAt(m.cushion, drop) === 'act').length, x = at(drop) * 100;
  return (
    <div className={'book' + (small ? ' book-small' : '')}>
      <div className="book-plot" ref={box} style={{ height }} role="img" aria-label={`${t('oIf', { n: drop })}: ${t('bkCount', { n: hit, m: marks.length })}`}>
        <i className="book-past" style={{ clipPath: `inset(0 ${(100 - x).toFixed(2)}% 0 0)` }} />
        <svg width={w} height={height} aria-hidden="true">{dots.list.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={dots.r} data-s={statusAt(d.c, drop)} />)}</svg>
        <b style={{ transform: `translateX(${x.toFixed(2)}%)` }} />
      </div>
      {set && <div className="book-axis"><input id={id} type="range" className="range" min={0} max={30} value={drop} onChange={e => set(+e.target.value)} aria-label={t('oIf', { n: drop })} style={{ '--at': drop / 30 } as object} />
        {[0, 10, 20, 30].map(n => <span key={n} style={{ left: at(n) * 100 + '%' }} aria-hidden="true">{n ? `−${n}%` : t('todayWord')}</span>)}</div>}
    </div>
  );
}
/** Invented loans for showing the chart. The same every time, and always labelled as examples. */
export const EXAMPLE: Mark[] = (() => {
  let s = 20261231; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let k = Math.imul(s ^ (s >>> 15), 1 | s); k = (k + Math.imul(k ^ (k >>> 7), 61 | k)) ^ k; return ((k ^ (k >>> 14)) >>> 0) / 4294967296; }, bell = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.9;
  return Array.from({ length: 180 }, (_, i) => ({ id: 'e' + i, cushion: Math.max(-0.02, 0.155 + bell() * 0.12) }));
})();
