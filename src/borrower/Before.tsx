import { useState } from 'react';
import { SpeakerHigh } from '@phosphor-icons/react';
import { ListenButton, useSay } from '../Chrome';
import { rupees, useI18n, type Key } from '../lib/i18n';
import { goldValue, limitFor, priceUsed, totalBack } from '../lib/loan';
import { useStore } from '../lib/store';
import { Amount, Choice, PaperReader } from './parts';

/** Largest loan whose own band allows it. A bigger loan can fall into a stricter band. */
export function maxLoan(value: number) {
  const lim = (due: number) => limitFor({ due, bullet: true, business: false, start: '2026-04-01' });
  return Math.max(...[250_000, 500_000, Infinity].map(cap => { const x = Math.min(cap, value * lim(cap)); return x <= value * lim(x) + 0.01 ? x : 0; }));
}
const TERMS: [Key, Key][] = [['tLtv', 'tLtvX'], ['tMargin', 'tMarginX'], ['tBullet', 'tBulletX'], ['tAuction', 'tAuctionX']];

export function Before() {
  const { t } = useI18n(), say = useSay(), s = useStore();
  const [grams, setGrams] = useState<number | undefined>(), [karat, setKarat] = useState(22), [open, setOpen] = useState<Key | null>(null);
  const [amount, setAmount] = useState<number | undefined>(), [months, setMonths] = useState<number | undefined>(12);
  const [offers, setOffers] = useState<{ rate?: number; fee?: number }[]>([{}, {}, {}]);
  const value = goldValue(grams ?? 0, karat, priceUsed(s.price)), most = maxLoan(value), safer = maxLoan(value * 0.8);
  // An offer counts once its rate is in.
  const backs = offers.map(o => (amount && months && o.rate !== undefined ? totalBack({ amount, months, rate: o.rate, fee: o.fee ?? 0 }) : null)), real = backs.filter(b => b !== null), best = Math.min(...real), top = Math.max(...real, 1);
  return (
    <>
      <section className="panel">
        <div className="head"><h1>{t('billTitle')}</h1><ListenButton text={`${t('worth')} ${rupees(value)}. ${t('maxLoan')} ${rupees(most)}. ${t('saferLoan')} ${rupees(safer)}. ${t('saferNote')}`} /></div>
        <div className="two">
          <div className="stack">
            <PaperReader photoLabel={t('billScan')} onFound={f => { if (f.grams) setGrams(f.grams); if (f.karat) setKarat(f.karat); }} />
            <Amount wide label={t('qGrams')} value={grams} onChange={setGrams} unit={t('gram')} step={0.5} />
            <Choice label={t('qKarat')} value={String(karat)} onChange={v => setKarat(+v)} options={['24', '22', '20', '18'].map(v => ({ value: v, label: v + 'K' }))} />
          </div>
          <dl className="ladder"><div><dt>{t('worth')}</dt><dd>{rupees(value)}</dd></div><div><dt>{t('maxLoan')}</dt><dd>{rupees(most)}</dd></div><div className="good"><dt>{t('saferLoan')}</dt><dd>{rupees(safer)}</dd><p>{t('saferNote')}</p></div></dl>
        </div>
      </section>

      <section className="panel">
        <div className="head"><h2>{t('offersTitle')}</h2><ListenButton text={real.length ? `${t('offerN', { n: backs.indexOf(best) + 1 })}. ${t('cheapest')}. ${t('payBack')} ${rupees(best)}` : t('offersTitle')} /></div>
        <div className="pair"><Amount label={t('loanAmount')} prefix="₹" value={amount} onChange={setAmount} step={5000} /><Amount label={t('months')} value={months} onChange={setMonths} step={1} /></div>
        <div className="offers">
          {offers.map((o, i) => { const put = (x: object) => setOffers(v => v.map((y, j) => (j === i ? { ...y, ...x } : y))); const back = backs[i], win = real.length > 1 && back === best; return (
            <article key={i} data-best={win}>
              <h3>{t('offerN', { n: i + 1 })}</h3>
              <Amount label={t('rate')} unit="%" value={o.rate} onChange={rate => put({ rate })} /><Amount label={t('fees')} prefix="₹" value={o.fee} onChange={fee => put({ fee })} />
              <div className="total"><span>{t('payBack')}</span><strong>{rupees(back ?? 0)}</strong><i style={{ transform: `scaleX(${(back ?? 0) / top})` }} />{back !== null && real.length > 1 && <b>{win ? t('cheapest') : t('moreBy', { amt: rupees(back - best) })}</b>}</div>
            </article>); })}
        </div>
      </section>

      <section className="panel">
        <div className="head"><div><h2>{t('paperTitle')}</h2><p>{t('tapHear')}</p></div></div>
        <div className="terms">{TERMS.map(([k, x]) => <button key={k} aria-expanded={open === k} onClick={() => { setOpen(open === k ? null : k); if (open !== k) say(t(k) + '. ' + t(x)); }}><b><SpeakerHigh weight="fill" aria-hidden="true" />{t(k)}</b><span className="fold"><span>{t(x)}</span></span></button>)}</div>
      </section>
    </>
  );
}
