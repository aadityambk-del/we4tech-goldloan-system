import { rupees, useI18n } from '../lib/i18n';
import type { Check } from '../lib/loan';
import { useGlide } from '../lib/motion';

const cut = (a: number, b: number) => ({ clipPath: `inset(0 ${(Math.max(0, 1 - b) * 100).toFixed(2)}% 0 ${(Math.max(0, a) * 100).toFixed(2)}%)` });
/** The gold's whole value as one bar: the loan, the room left, and the part the bank keeps as its margin. The upright mark is the loan limit. */
export function Cover({ c, due, small, plain }: { c: Check; due: number; small?: boolean; plain?: boolean }) {
  const { t } = useI18n(), full = Math.max(c.value, due), limit = c.allowed / full, loan = due / full, used = Math.round((due / c.allowed) * 100);
  const [value, allowed, owed, gap] = [useGlide(c.value), useGlide(c.allowed), useGlide(due), useGlide(c.cash || c.allowed - due)];
  return (
    <div className={'cover' + (small ? ' cover-small' : '')} data-status={c.status}>
      <div className="cover-bar" role="img" aria-label={`${t('limitUsed')} ${used}%`}>
        <i className="cv-gold" style={cut(0, c.value / full)} /><i className="cv-margin" style={cut(limit, c.value / full)} />
        <i className="cv-loan" style={cut(0, Math.min(loan, limit))} /><i className="cv-over" style={cut(limit, Math.max(limit, loan))} />
        <b style={{ transform: `translateX(${(limit * 100).toFixed(2)}%)` }} />
      </div>
      {!small && !plain && <dl>
        <div><dt><i className="cv-loan" />{t('loanSide')}</dt><dd>{rupees(owed)}</dd></div>
        <div className="cover-gap"><dt><i className={c.cash ? 'cv-over' : 'cv-gold'} />{t(c.cash ? 'bankMayAsk' : 'oRoom')}</dt><dd>{rupees(gap)}</dd></div>
        <div><dt><i className="cv-limit" />{t('loanLimit')}</dt><dd>{rupees(allowed)}</dd></div>
        <div><dt><i className="cv-margin" />{t('goldValue')}</dt><dd>{rupees(value)}</dd></div>
      </dl>}
    </div>
  );
}
