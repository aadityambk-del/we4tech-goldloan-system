import { useMemo, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { ListenButton } from '../Chrome';
import { Amount, Choice } from '../borrower/parts';
import { rupees, useI18n } from '../lib/i18n';
import { check, priceUsed } from '../lib/loan';
import { indiaDay, useMarket } from '../lib/prices';
import { useStore } from '../lib/store';
import { setTrial, trialLoan, useTrial } from '../lib/trial';
import { Beam } from '../market/Beam';
import { Card, Days, Rings } from '../market/Cards';
import { Roll } from '../market/Roll';
import { SourceTag } from '../market/Source';
import { bankYear, Year } from '../market/Year';
import { StatusTag } from '../StatusTag';

/** The first screen is a weighing scale: the loan against what the gold can cover, on any real day of the last year. */
export function Hero() {
  const { t } = useI18n(), trial = useTrial(), m = useMarket(), today = priceUsed(useStore().price), loan = trialLoan(trial), [day, setDay] = useState<number | null>(null);
  const marks = useMemo(() => bankYear(m.days, today, indiaDay(Date.now())), [m.days, today]), end = marks.length - 1, at = Math.min(day ?? end, end), c = check(loan, marks[at].price);
  const say = c.status === 'act' ? t('actSay', { amt: rupees(c.cash) }) : t('hRoom', { n: Math.floor(c.cushion * 100) });
  const go = (i: number) => setDay(i >= end ? null : i);
  return (
    <section className="hx"><div className="bento">
      <section className="card weigh">
        <div className="hx-words"><h1>{t('heroTitle')}</h1><p>{t('heroText')}</p></div>
        <Beam c={c} due={loan.due}><StatusTag status={c.status} big /><p aria-live={at === end ? 'polite' : 'off'}>{say}</p></Beam>
        <div className="hx-side"><div className="row"><Button size="lg" variant="primary" className="big" label={t('checkLoan')} href="#/app" /><ListenButton text={`${t('heroTitle')}. ${t('heroText')}`} /></div>
          <p className="hx-price"><span>{t('gold24')} <SourceTag /></span><strong><Roll n={m.price} /></strong></p></div>
      </section>
      <Year marks={marks} loan={loan} at={at} onAt={go} />
      <Rings marks={marks} at={at} loan={loan} />
      <Days marks={marks} at={at} loan={loan} onAt={go} />
      <Card title={t('hTry')} className="hx-in">
        <Amount label={t('weight')} value={trial.grams} onChange={grams => setTrial({ grams })} unit={t('gram')} step={0.5} />
        <div className="field"><span>{t('purity')}</span><Choice label={t('purity')} value={String(trial.karat)} onChange={v => setTrial({ karat: +v })} options={['24', '22', '20', '18'].map(v => ({ value: v, label: v + 'K' }))} /></div>
        <Amount label={t('toRepay')} prefix="₹" value={trial.due} onChange={due => setTrial({ due })} step={500} /></Card>
    </div></section>
  );
}
