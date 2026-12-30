import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { ListenButton } from '../Chrome';
import { rupees, useI18n } from '../lib/i18n';
import { check, priceUsed } from '../lib/loan';
import { change } from '../lib/market';
import { useMarket } from '../lib/prices';
import { useStore } from '../lib/store';
import { Change, Money, Spark } from '../market/Bits';
import { Cover } from '../market/Cover';
import { setTrial, trialLoan, useTrial } from '../lib/trial';
import { MarketChart } from '../market/MarketChart';
import { PriceNote } from '../market/Source';
import { Ticker } from '../market/Ticker';
import { StatusTag } from '../StatusTag';
import { Amount, Choice } from '../borrower/parts';

export function Home() {
  const { t } = useI18n(), s = useStore(), today = priceUsed(s.price);
  const trial = useTrial(), { grams, karat, due } = trial, loan = trialLoan(trial);
  const [day, setDay] = useState<number | null>(null), [drop, setDrop] = useState(0);
  const m = useMarket(), data = m.all;
  const c = check(loan, day ?? today * (1 - drop / 100));
  const say = c.status === 'act' ? t('actSay', { amt: rupees(c.cash) }) : t(c.status === 'safe' ? 'safeSay' : 'carefulSay');
  const closes = data.map(d => d.close), week = closes.filter((_, i) => i % 9 === 0);
  return (
    <>
      <Ticker />
      <div className="wrap home">
        <div className="hero"><div><h1>{t('navMarket')}</h1><p>{t('priceX')}</p></div><div className="row"><Button size="lg" variant="primary" className="big" label={t('checkLoan')} href="#/app" /><ListenButton text={`${t('navMarket')}. ${t('priceX')}`} /></div></div>

        <div className="desk desk-fill">
          <section className="panel"><MarketChart days={m.days} now={m.now} warnAt={c.warnAt} test={drop ? c.price : undefined} height={372} onDay={p => { setDrop(0); setDay(p); }} /></section>
          <section className="panel ticket" data-status={c.status}>
            <h2>{t('checkTitle')}</h2><p className="fine">{t('exampleNums')}</p>
            <Amount label={t('weight')} value={grams} onChange={grams => setTrial({ grams })} unit={t('gram')} step={0.5} />
            <div className="field"><span>{t('purity')}</span><Choice label={t('purity')} value={String(karat)} onChange={v => setTrial({ karat: +v })} options={['24', '22', '20', '18'].map(v => ({ value: v, label: v + 'K' }))} /></div>
            <Amount label={t('toRepay')} prefix="₹" value={due} onChange={due => setTrial({ due })} step={500} />
            <Cover plain c={c} due={loan.due} />
            <dl className="sum"><div><dt>{t('goldValue')}</dt><dd>{rupees(c.value)}</dd></div><div><dt>{t('loanLimit')}</dt><dd>{rupees(c.allowed)}</dd></div><div className="sum-main"><dt>{t('bankMayAsk')}</dt><dd>{rupees(c.cash)}</dd></div></dl>
            <div className="verdict" data-status={c.status}><StatusTag status={c.status} /><p aria-live={day === null ? 'polite' : 'off'}>{say}</p></div>
          </section>
        </div>
        <p className="fine"><PriceNote /> {t('estimate')}</p>

        <div className="two">
          <section className="panel flush"><h2>{t('scenTitle')}</h2>
            <div className="scroll"><table className="tbl"><thead><tr><th>{t('priceFall')}</th><th className="n">{t('goldPrice')}</th><th className="n">{t('loanLimit')}</th><th className="n">{t('bankMayAsk')}</th><th>{t('oStatus')}</th></tr></thead>
              <tbody>{[-20, -10, 0, 5, 10, 20].map(d => { const k = check(loan, today * (1 - d / 100)); return (
                <tr key={d} aria-selected={drop === d && day === null}><td><button className="pick-row" aria-pressed={drop === d} onClick={() => setDrop(d)}>{d ? `${d < 0 ? '+' : '−'}${Math.abs(d)}%` : t('todayWord')}</button></td><td className="n">{rupees(k.price)}</td><td className="n"><Money n={k.allowed} /></td><td className="n"><b><Money n={k.cash} /></b></td><td><StatusTag status={k.status} /></td></tr>); })}</tbody></table></div>
          </section>
          <section className="panel flush"><h2>{t('ratesTitle')}</h2>
            <div className="scroll"><table className="tbl"><thead><tr><th>{t('purity')}</th><th className="n">1 {t('gram')}</th><th className="n">10 {t('gram')}</th><th className="n">{t('month1')}</th><th className="n">{t('year1')}</th></tr></thead>
              <tbody>{[24, 22, 20, 18].map(k => <tr key={k}><td><b>{k}K</b></td><td className="n">{rupees((m.price * k) / 24)}</td><td className="n">{rupees((m.price * k) / 2.4)}</td><td className="n"><Change pct={change(data, 22).pct} /></td><td className="n"><span className="with-spark"><Spark data={week} /><Change pct={change(data, 261).pct} /></span></td></tr>)}</tbody></table></div>
            <dl className="facts"><div><dt>{t('yearHigh')}</dt><dd>{rupees(Math.max(...closes))}</dd></div><div><dt>{t('yearLow')}</dt><dd>{rupees(Math.min(...closes))}</dd></div><div><dt>{t('avgShort')}</dt><dd>{rupees(s.price.avg30)}</dd></div></dl>
          </section>
        </div>
      </div>
    </>
  );
}
