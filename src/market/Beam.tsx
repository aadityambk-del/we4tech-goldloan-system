import { useEffect, useRef, type ReactNode } from 'react';
import { rupees, useI18n } from '../lib/i18n';
import { tiltFor, type Check } from '../lib/loan';
import { calm } from '../lib/motion';

const TURN = 6;
/** A weighing beam made of type. What the gold can cover sits on one side, the loan on the other: the heavier side sinks and its figures get bolder. Level is exactly the loan limit. */
export function Beam({ c, due, children, small }: { c: Check; due: number; children?: ReactNode; small?: boolean }) {
  const { t } = useI18n(), beam = useRef<HTMLDivElement>(null), gold = useRef<HTMLElement>(null), loan = useRef<HTMLElement>(null);
  const goal = useRef(0), wake = useRef(() => {}), to = tiltFor(c.cushion);
  useEffect(() => {
    let id = 0, last = 0, v = 0, x = goal.current;
    const show = () => {
      if (!beam.current || !gold.current || !loan.current) return;
      beam.current.style.transform = `rotate(${(-x * TURN).toFixed(3)}deg)`;
      const w = Math.max(-1, Math.min(1, x * 1.6));
      gold.current.style.fontWeight = String(Math.round(500 + w * 300)); loan.current.style.fontWeight = String(Math.round(500 - w * 300));
    };
    const tick = (now: number) => {
      id = 0; let left = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      for (; left > 0; left -= 0.008) { const h = Math.min(left, 0.008); v += ((goal.current - x) * 95 - v * 11) * h; x += v * h; }
      if (Math.abs(goal.current - x) < 0.0005 && Math.abs(v) < 0.002) { x = goal.current; v = 0; last = 0; }
      show(); if (x !== goal.current) id = requestAnimationFrame(tick);
    };
    wake.current = () => { if (calm() || document.hidden) { x = goal.current; v = 0; show(); } else if (!id) { last = 0; id = requestAnimationFrame(tick); } };
    show(); return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => { goal.current = to; wake.current(); }, [to]);
  return (
    <div className={'beam' + (small ? ' beam-small' : '')} data-status={c.status}>
      <div className="beam-arm" ref={beam}>
        <dl><div className="beam-gold"><dd><b ref={gold}>{rupees(c.allowed)}</b></dd><dt>{t('beamGold')}</dt></div>
          <div className="beam-loan"><dd><b ref={loan}>{rupees(due)}</b></dd><dt>{t('loanSide')}</dt></div></dl>
      </div>
      <svg className="beam-foot" viewBox="0 0 40 30" aria-hidden="true"><path d="M20 0 40 30H0Z" /></svg>
      {children && <div className="beam-say">{children}</div>}
    </div>
  );
}
