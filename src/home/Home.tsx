import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { ArrowSquareOut, Bank, CaretRight, Coins, Handshake, ShieldCheck, WarningCircle } from '@phosphor-icons/react';
import { ListenButton } from '../Chrome';
import { RBI } from '../SiteNav';
import { rupees, useI18n, type Key } from '../lib/i18n';
import { check, priceUsed, type Loan } from '../lib/loan';
import { change } from '../lib/market';
import { useMarket } from '../lib/prices';
import { useStore } from '../lib/store';
import { Change, Money, Spark, UseBar } from '../market/Bits';
import { MarketChart } from '../market/MarketChart';
import { PriceNote } from '../market/Source';
import { Ticker } from '../market/Ticker';
import { StatusTag } from '../StatusTag';
import { Amount, Choice } from '../borrower/parts';

const STAGES: { k: Key; I: typeof Coins; links: [Key, string][] }[] = [
  { k: 'stB', I: Coins, links: [['billTitle', 'new'], ['offersTitle', 'new'], ['paperTitle', 'new']] },
  { k: 'stD', I: ShieldCheck, links: [['isSafe', ''], ['planTitle', 'pay'], ['familyTitle', '']] },
  { k: 'stT', I: WarningCircle, links: [['letterTitle', 'letter'], ['letterReady', 'letter'], ['rulesTitle', 'letter']] },
  { k: 'stA', I: Handshake, links: [['returnTitle', 'return'], ['lateTitle', 'return'], ['soldTitle', 'return']] },
];

export function Home() {
  const { t } = useI18n(), s = useStore(), today = priceUsed(s.price);
  const [grams, setGrams] = useState<number | undefined>(9), [karat, setKarat] = useState(22), [due, setDue] = useState<number | undefined>(88000);
  const [day, setDay] = useState<number | null>(null), [drop, setDrop] = useState(0);
  const m = useMarket(), data = m.all;
  const loan: Loan = { id: '', name: '', lender: '', grams: grams || 0.01, karat, due: due || 1, bullet: true, business: false, start: '2026-04-01', end: '' };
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
            <Amount label={t('weight')} value={grams} onChange={setGrams} unit={t('gram')} step={0.5} />
            <div className="field"><span>{t('purity')}</span><Choice label={t('purity')} value={String(karat)} onChange={v => setKarat(+v)} options={['24', '22', '20', '18'].map(v => ({ value: v, label: v + 'K' }))} /></div>
            <Amount label={t('toRepay')} prefix="₹" value={due} onChange={setDue} step={1000} />
            <UseBar c={c} due={loan.due} />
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

        <section className="services"><h2>{t('servicesTitle')}</h2><div className="stages">{STAGES.map(({ k, I, links }) => <div key={k}><h3><I size={22} aria-hidden="true" />{t(k)}</h3>{links.map(([l, to]) => <a key={l} href={'#/app' + (to && '/' + to)}>{t(l)}<CaretRight aria-hidden="true" /></a>)}</div>)}</div></section>

        <section className="panel for-office"><Bank size={30} aria-hidden="true" /><div><h2>{t('officeTitle')}</h2><p>{t('officeText')}</p></div><Button size="lg" className="big" label={t('openOffice')} href="#/office" /></section>

        <section className="rights"><h2>{t('rightsTitle')}</h2><ul>{(['r1', 'r2', 'r3'] as const).map(r => <li key={r}><ShieldCheck size={24} aria-hidden="true" />{t(r)}</li>)}</ul><a href={RBI} target="_blank" rel="noreferrer">{t('rightsSource')} <ArrowSquareOut aria-hidden="true" /></a></section>
      </div>
    </>
  );
}
