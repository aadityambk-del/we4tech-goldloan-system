import { rupees } from '../lib/i18n';
import { useGlide } from '../lib/motion';

export const Money = ({ n }: { n: number }) => <>{rupees(useGlide(n))}</>;
export function Change({ pct, abs }: { pct: number; abs?: number }) {
  const s = pct < 0 ? '−' : '+';
  return <span className="chg" data-up={pct >= 0}>{abs !== undefined && `${s}${rupees(Math.abs(abs))} `}{abs !== undefined ? `(${s}${Math.abs(pct).toFixed(2)}%)` : `${s}${Math.abs(pct).toFixed(2)}%`}</span>;
}
export function Spark({ data }: { data: number[] }) {
  const lo = Math.min(...data), hi = Math.max(...data);
  return <svg className="spark" data-up={data[data.length - 1] >= data[0]} viewBox="0 0 96 28" aria-hidden="true"><polyline pathLength={1} points={data.map((v, i) => `${((i / (data.length - 1)) * 96).toFixed(1)},${(26 - ((v - lo) / (hi - lo || 1)) * 24).toFixed(1)}`).join(' ')} /></svg>;
}
