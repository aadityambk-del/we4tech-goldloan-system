import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, EnvelopeOpen, WarningCircle } from '@phosphor-icons/react';
import { maxLoan } from '../borrower/Before';
import { fmtDate, rupees, useI18n, type Key } from '../lib/i18n';
import { check, goldValue } from '../lib/loan';
import { Cover } from '../market/Cover';
import { StatusTag } from '../StatusTag';
import { LOAN, PAY, story } from './numbers';

const last = story.price[story.n - 1], paid = LOAN.due - PAY * 3, now = check({ ...LOAN, due: paid }, last), value = goldValue(LOAN.grams, LOAN.karat, last), most = maxLoan(value), safer = maxLoan(value * 0.8);
/** Four small working views, worked out for the same example loan as the story above. */
export function View({ n }: { n: number }) {
  const { t, lang } = useI18n();
  const views: ReactNode[] = [
    <dl className="mo-bars">{([['worth', value, 'g'], ['maxLoan', most, 'l'], ['saferLoan', safer, 's']] as [Key, number, string][]).map(([k, v, c]) => <div key={k} data-c={c}><dt>{t(k)}</dt><dd>{rupees(v)}</dd><i style={{ transform: `scaleX(${v / value})` }} /></div>)}<p>{t('saferNote')}</p></dl>,
    <div className="mo-steps">{[0, 1, 2, 3].map(k => { const due = LOAN.due - PAY * k, c = check({ ...LOAN, due }, last); return <div key={k}><span>{k ? `${t('payPart')} ${k}` : t('todayWord')}</span><b>{rupees(due)}</b><StatusTag status={c.status} /><Cover small c={c} due={due} /></div>; })}</div>,
    <div className="mo-letter"><div className="mo-paper"><EnvelopeOpen size={26} aria-hidden="true" /><p>{t('letterSays', { amt: rupees(9500), date: fmtDate('2027-01-15', lang) })}</p></div><dl><div><dt>{t('bankSays')}</dt><dd>{rupees(9500)}</dd></div><div><dt>{t('weSay')}</dt><dd>{rupees(story.ask)}</dd></div></dl><p className="mo-verdict bad"><WarningCircle weight="fill" aria-hidden="true" />{t('matchNo', { amt: rupees(9500 - story.ask) })}</p></div>,
    <table className="mo-weigh"><thead><tr><th>{t('piece')}</th><th>{t('wasG')}</th><th>{t('weightNow')}</th></tr></thead><tbody>
      <tr><td>{t('exChain')}<small className="ok"><Check weight="bold" aria-hidden="true" />{t('matches')}</small></td><td>6.0 {t('gram')}</td><td>6.0 {t('gram')}</td></tr>
      <tr><td>{t('exRing')}<small className="bad"><WarningCircle weight="fill" aria-hidden="true" />{t('lessBy', { n: 0.3 })}</small></td><td>3.0 {t('gram')}</td><td>2.7 {t('gram')}</td></tr></tbody></table>,
    <div className="mo-now"><StatusTag status={now.status} /><strong>{t('hRoom', { n: Math.floor(now.cushion * 100) })}</strong><Cover c={now} due={paid} /></div>,
  ];
  return <div className="mo-view"><p className="mo-tag">{t('exLoan')}</p>{views[n]}</div>;
}
const STEPS: { h: Key; x: Key; l: Key; to: string }[] = [
  { h: 'stB', x: 'm1x', l: 'billTitle', to: 'app/new' }, { h: 'stD', x: 'm2x', l: 'isSafe', to: 'app' }, { h: 'stT', x: 'm3x', l: 'letterTitle', to: 'app/letter' }, { h: 'stA', x: 'm4x', l: 'returnTitle', to: 'app/return' },
];
/** The view beside the words changes as each moment scrolls into the middle. On a phone each moment carries its own view. */
export function Moments() {
  const { t } = useI18n(), root = useRef<HTMLDivElement>(null), [on, setOn] = useState(0);
  useEffect(() => {
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setOn(+(e.target as HTMLElement).dataset.n!); }), { rootMargin: '-50% 0px -50% 0px' });
    root.current!.querySelectorAll('[data-n]').forEach(x => o.observe(x)); return () => o.disconnect();
  }, []);
  return (
    <section className="mo wrap"><h2>{t('mTitle')}</h2>
      <div className="mo-grid" ref={root}>
        <div className="mo-list">{STEPS.map((s, n) => <article key={s.h} data-n={n} data-on={on === n}><h3>{t(s.h)}</h3><p>{t(s.x)}</p><a href={'#/' + s.to}>{t(s.l)}</a><div className="mo-own"><View n={n} /></div></article>)}</div>
        <div className="mo-stage" aria-hidden="true"><div>{STEPS.map((s, n) => <div key={s.h} data-on={on === n}><View n={n} /></div>)}</div></div>
      </div>
    </section>
  );
}
