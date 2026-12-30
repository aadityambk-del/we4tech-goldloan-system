import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { DateInput } from '@astryxdesign/core/DateInput';
import { ArrowsLeftRight, Clock, Coins, HandCoins, PaperPlaneTilt } from '@phosphor-icons/react';
import { ListenButton } from '../Chrome';
import { fmtDate, rupees, useI18n, type Key } from '../lib/i18n';
import { check, priceUsed } from '../lib/loan';
import { uid, update, useLoan, useStore } from '../lib/store';
import { Amount, Choice, Letter, PaperReader } from './parts';

const QS: Key[] = ['q1', 'q2', 'q3', 'q4'], CS: Key[] = ['c1', 'c2', 'c3', 'c4'];

export function NoticePage() {
  const { t, lang } = useI18n(), s = useStore(), loan = useLoan();
  const [amt, setAmt] = useState<number>(), [date, setDate] = useState<string>(), [read, setRead] = useState<boolean | null>(null);
  const [kind, setKind] = useState<'time' | 'math'>('time'), [ans, setAns] = useState<Record<number, 'y' | 'n' | 'x'>>({}), [sent, setSent] = useState(false);
  const c = check(loan, priceUsed(s.price)), gap = Math.abs((amt ?? 0) - c.cash), close = gap <= Math.max(500, 0.1 * (amt ?? 0));
  const says = amt ? t('letterSays', { amt: rupees(amt), date: date ? fmtDate(date, lang) : t('notSure') }) : '';
  const compare = close ? t('matchOk') : t('matchNo', { amt: rupees(gap) });
  const need = amt || c.cash;
  const bank = loan.lender || t('bank'), broken = Object.entries(ans).filter(([, v]) => v === 'n').map(([k]) => +k);
  const body = t(kind === 'time' ? 'bodyTime' : 'bodyMath', { bank, name: loan.name, amt: rupees(kind === 'time' ? amt || c.cash : c.cash) });
  return (
    <>
      <section className="panel">
        <div className="head"><div><h1>{t('letterTitle')}</h1><p>{t('letterText')}</p></div><ListenButton text={says ? `${says} ${compare}` : `${t('letterTitle')} ${t('letterText')}`} /></div>
        <PaperReader photoLabel={t('wPhoto')} onFound={(f, ok) => { setAmt(f.amount); setDate(f.end); setRead(ok && !!f.amount); }} />
        {read !== null && <>
          {!read && <p className="note" role="status">{t('readFail')}</p>}
          {says && <p className="says" role="status">{says}</p>}
          <div className="pair"><Amount label={t('bankSays')} prefix="₹" value={amt} onChange={setAmt} /><DateInput size="lg" label={t('lastDate')} value={date as never} onChange={setDate} /></div>
          {!!amt && <div className="versus"><div><span>{t('bankSays')}</span><strong>{rupees(amt)}</strong></div><div><span>{t('weSay')}</span><strong>{rupees(c.cash)}</strong></div><p className={close ? 'ok' : 'bad'}>{compare}</p></div>}
        </>}
      </section>

      <section className="todo">
        <h2>{t('whatDo')}</h2>
        <div className="todo-list four">
          <a href="#/app/pay"><HandCoins weight="regular" aria-hidden="true" /><span>{t('payPart')}</span><strong>{c.cash || amt ? rupees(amt || c.cash) : t('nothingNow')}</strong></a>
          <div><Coins weight="regular" aria-hidden="true" /><span>{t('addGold')}</span><strong>{c.cash || amt ? rupees((amt || c.cash) / c.limit) : t('nothingNow')}</strong></div>
          <button onClick={() => { setKind('time'); document.getElementById('letter')?.scrollIntoView({ behavior: 'smooth' }); }}><Clock weight="regular" aria-hidden="true" /><span>{t('askTime')}</span><strong>{t(need ? 'readyLetter' : 'nothingNow')}</strong></button>
          <a href="#/app/new"><ArrowsLeftRight weight="regular" aria-hidden="true" /><span>{t('moveLoan')}</span><strong><small>{t('moveNote')}</small></strong></a>
        </div>
      </section>

      {need > 0 && <div id="letter"><Choice label={t('letterReady')} value={kind} onChange={setKind} options={[{ value: 'time', label: t('letterTime') }, { value: 'math', label: t('letterMath') }]} /><Letter title={t('letterReady')} body={body} /></div>}

      <section className="panel">
        <div className="head"><h2>{t('rulesTitle')}</h2><ListenButton text={QS.map(q => t(q)).join(' ')} /></div>
        <ol className="rules">{QS.map((q, i) => <li key={q}><p>{t(q)}</p><Choice label={t(q)} value={ans[i + 1]} onChange={v => { setSent(false); setAns(a => ({ ...a, [i + 1]: v })); }} options={[{ value: 'y', label: t('yes') }, { value: 'n', label: t('no') }, { value: 'x', label: t(i ? 'notYet' : 'notSure') }]} /></li>)}</ol>
        {Object.keys(ans).length === 4 && <p className={'note' + (broken.length ? ' note-bad' : ' note-good')} role="status">{broken.length ? t('rulesBad', { n: broken.length }) : t('rulesGood')}</p>}
      </section>
      {broken.length > 0 && <Letter title={t('complaint')} body={t('bodyComplaint', { bank, name: loan.name, list: broken.map(i => '• ' + t(CS[i - 1])).join('\n') })}>
        {sent ? <p className="note note-good" role="status">{t('sentDemo')}</p> : <Button className="big" size="lg" label={t('sendDemo')} icon={<PaperPlaneTilt size={20} weight="fill" />} onClick={() => { const id = uid(); update(x => ({ complaints: [{ id, name: loan.name, bank, rules: broken, at: Date.now(), asked: false }, ...x.complaints] })); setSent(true); }} />}
      </Letter>}
    </>
  );
}
