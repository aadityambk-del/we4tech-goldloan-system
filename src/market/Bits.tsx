import { rupees, useI18n } from '../lib/i18n';
import type { Check } from '../lib/loan';
import { useGlide } from '../lib/motion';

export const Money = ({ n }: { n: number }) => <>{rupees(useGlide(n))}</>;
export function Change({ pct, abs }: { pct: number; abs?: number }) {
  const s = pct < 0 ? '−' : '+';
  return <span className="chg" data-up={pct >= 0}>{abs !== undefined && `${s}${rupees(Math.abs(abs))} `}{abs !== undefined ? `(${s}${Math.abs(pct).toFixed(2)}%)` : `${s}${Math.abs(pct).toFixed(2)}%`}</span>;
}
/** How much of today's loan limit the loan takes up. The mark is the limit itself. */
export function UseBar({ c, due, small }: { c: Check; due: number; small?: boolean }) {
  const { t } = useI18n(), used = due / c.allowed;
  return (
    <div className={'use' + (small ? ' use-small' : '')} data-status={c.status}>
      {!small && <div className="use-top"><span>{t('limitUsed')}</span><b>{Math.round(used * 100)}%</b></div>}
      <div className="use-track" role="img" aria-label={`${t('limitUsed')} ${Math.round(used * 100)}%`}><i style={{ transform: `scaleX(${Math.min(1, used / 1.25)})` }} /></div>
    </div>
  );
}
export function Spark({ data }: { data: number[] }) {
  const lo = Math.min(...data), hi = Math.max(...data);
  return <svg className="spark" data-up={data[data.length - 1] >= data[0]} viewBox="0 0 96 28" aria-hidden="true"><polyline pathLength={1} points={data.map((v, i) => `${((i / (data.length - 1)) * 96).toFixed(1)},${(26 - ((v - lo) / (hi - lo || 1)) * 24).toFixed(1)}`).join(' ')} /></svg>;
}
