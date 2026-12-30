import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { calm } from '../lib/motion';
import { Book, EXAMPLE, statusAt } from '../market/Book';

/** The bank's chart with invented loans. It plays one fall by itself, then belongs to the visitor. */
export function BookDemo({ id }: { id: string }) {
  const { t } = useI18n(), root = useRef<HTMLDivElement>(null), [drop, setDrop] = useState(0), mine = useRef(false);
  useEffect(() => {
    if (calm()) { setDrop(12); return; }
    let f = 0; const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; o.disconnect(); const t0 = performance.now();
      const tick = (n: number) => { if (mine.current) return; const p = Math.min(1, Math.max(0, (n - t0 - 400) / 2200)), k = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2; setDrop(Math.round(k * 12)); if (p < 1) f = requestAnimationFrame(tick); };
      f = requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    o.observe(root.current!); return () => { o.disconnect(); cancelAnimationFrame(f); };
  }, []);
  const n = EXAMPLE.filter(m => statusAt(m.cushion, drop) === 'act').length;
  return (
    <div className="book-demo" ref={root}>
      <p className="book-say"><strong>{t('oIf', { n: drop })}</strong><span>{t('bkCount', { n, m: EXAMPLE.length })}</span></p>
      <Book id={id} marks={EXAMPLE} drop={drop} height={250} set={v => { mine.current = true; setDrop(v); }} />
      <p className="fine">{t('bkExample', { n: EXAMPLE.length })}</p>
    </div>
  );
}
