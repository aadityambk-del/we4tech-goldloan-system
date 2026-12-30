import { useState } from 'react';
import { DateInput } from '@astryxdesign/core/DateInput';
import { Check, WarningCircle } from '@phosphor-icons/react';
import { ListenButton } from '../Chrome';
import { fmtDate, rupees, useI18n } from '../lib/i18n';
import { auctionResult, lateReturn, type Loan } from '../lib/loan';
import { useLoan, useStore } from '../lib/store';
import { Amount } from './parts';

export function Return() {
  const { t, lang } = useI18n(), s = useStore(), loan = useLoan() as Loan | undefined;
  const items = s.items.filter(i => i.loanId === loan?.id);
  const [now, setNow] = useState<Record<string, number | undefined>>({}), [paid, setPaid] = useState<string>(), [got, setGot] = useState<string>();
  const [sold, setSold] = useState<number>(), [due, setDue] = useState<number | undefined>(loan?.due), [cost, setCost] = useState<number>();
  const late = paid && got && got >= paid ? lateReturn(paid, got) : null;
  const lateText = late ? (late.days ? t('lateYes', { n: late.days, amt: rupees(late.owed) }) : t('lateNo', { date: fmtDate(late.deadline, lang) })) : '';
  const left = sold ? auctionResult(sold, due ?? 0, cost ?? 0) : null;
  return (
    <>
      <section className="panel">
        <div className="head"><div><h1>{t('returnTitle')}</h1><p>{t('returnText')}</p></div><ListenButton text={`${t('returnTitle')}. ${t('returnText')}`} /></div>
        {items.length ? <ul className="weigh-back">{items.map(i => { const n = now[i.id], short = n === undefined ? 0 : Math.round((i.grams - n) * 100) / 100; return (
          <li key={i.id}>{i.photo && <img src={i.photo} alt="" />}<div><b>{i.name}</b><span>{i.grams} {t('gram')}</span></div><Amount label={t('weightNow')} unit={t('gram')} value={n} onChange={v => setNow(x => ({ ...x, [i.id]: v }))} />
            <p className={'match ' + (n === undefined ? '' : short > 0.02 ? 'bad' : 'ok')} role="status">{n !== undefined && (short > 0.02 ? <><WarningCircle weight="fill" /> {t('lessBy', { n: short })}</> : <><Check weight="bold" /> {t('matches')}</>)}</p></li>); })}</ul> : <p className="fine">{t('returnEmpty')}</p>}
      </section>
      <div className="two">
        <section className="panel">
          <div className="head"><h2>{t('lateTitle')}</h2><ListenButton text={lateText || t('r1') + ' ' + t('r2')} /></div>
          <div className="stack"><DateInput size="lg" label={t('paidOn')} value={paid as never} onChange={setPaid} /><DateInput size="lg" label={t('gotOn')} min={paid as never} value={got as never} onChange={setGot} />
            <p className={'note' + (late ? (late.days ? ' note-bad' : ' note-good') : '')} role="status">{lateText || t('r1')}</p></div>
        </section>
        <section className="panel">
          <div className="head"><h2>{t('soldTitle')}</h2><ListenButton text={left === null ? t('r3') : `${t(left >= 0 ? 'getBack' : 'stillOwe')} ${rupees(Math.abs(left))}. ${left >= 0 ? t('sevenDays') : ''}`} /></div>
          <div className="stack"><Amount wide label={t('soldFor')} prefix="₹" value={sold} onChange={setSold} /><Amount wide label={t('owed')} prefix="₹" value={due} onChange={setDue} /><Amount wide label={t('costs')} prefix="₹" value={cost} onChange={setCost} />
            {left !== null && <div className="result" role="status"><span>{t(left >= 0 ? 'getBack' : 'stillOwe')}</span><strong>{rupees(Math.abs(left))}</strong>{left >= 0 && <p>{t('sevenDays')}</p>}</div>}</div>
        </section>
      </div>
    </>
  );
}
