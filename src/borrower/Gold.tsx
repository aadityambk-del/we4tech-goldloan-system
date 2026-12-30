import { useMemo, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog } from '@astryxdesign/core/Dialog';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Bank, CaretRight, Clock, Coins, FileText, HandCoins, PencilSimple, Plus, Trash, WhatsappLogo } from '@phosphor-icons/react';
import { ListenButton } from '../Chrome';
import { rupees, useI18n } from '../lib/i18n';
import { check, goldValue, priceUsed } from '../lib/loan';
import { goLive, indiaDay, useMarket } from '../lib/prices';
import { calm } from '../lib/motion';
import { update, useLoan, useStore } from '../lib/store';
import { Money } from '../market/Bits';
import { Beam } from '../market/Beam';
import { Days, Rings } from '../market/Cards';
import { bankYear } from '../market/Year';
import { Cover } from '../market/Cover';
import { MarketChart } from '../market/MarketChart';
import { PriceNote } from '../market/Source';
import { StatusTag } from '../StatusTag';
import { Amount } from './parts';
import { ShareBank } from './ShareBank';

export function Gold() {
  const { t } = useI18n(), s = useStore(), loan = useLoan(), top = useRef<HTMLElement>(null);
  const [drop, setDrop] = useState(0), [edit, setEdit] = useState(false), [bad, setBad] = useState(false), [day, setDay] = useState<number | null>(null);
  const today = priceUsed(s.price), price = day ?? today * (1 - drop / 100), c = check(loan, price), now = check(loan, today);
  const m = useMarket(), marks = useMemo(() => bankYear(m.days, today, indiaDay(Date.now())), [m.days, today]), [picked, pick] = useState<number | null>(null), at = Math.min(picked ?? marks.length - 1, marks.length - 1);
  const words = (k: typeof c) => (k.status === 'act' ? t('actSay', { amt: rupees(k.cash) }) : t(k.status === 'safe' ? 'safeSay' : 'carefulSay'));
  const headline = words(c), warn = t('warnAt', { amt: rupees(c.warnAt) });
  const notice = s.notices.filter(n => n.loanId === loan.id && !n.seen).at(-1), items = s.items.filter(i => i.loanId === loan.id);
  const tell = () => { const n = s.family.phone.replace(/\D/g, '').slice(-10); if (!/^[6-9]\d{9}$/.test(n)) { setBad(true); return; } open(`https://wa.me/91${n}?text=${encodeURIComponent(t('familyMsg', { name: loan.name, status: t(now.status), say: words(now), warn }))}`, '_blank', 'noopener'); };
  return (
    <>
      {notice && <section className="bank-msg" role="alert"><Bank size={28} weight="fill" aria-hidden="true" /><div><h2>{t('fromBank')}</h2><p>{notice.text}</p></div><div className="row"><ListenButton text={notice.text} /><Button className="big" size="lg" variant="primary" label={t('seen')} onClick={() => update(x => ({ notices: x.notices.map(n => (n.id === notice.id ? { ...n, seen: true } : n)) }))} /></div></section>}

      <section className="state" ref={top} data-status={c.status}>
        <div className="state-top"><div aria-live={day === null ? 'polite' : 'off'}><StatusTag status={c.status} big /><h1>{headline}</h1><p>{warn}</p></div>
          <div className="row"><Button className="big" size="lg" variant="primary" label={t('repMake')} icon={<FileText size={20} weight="fill" />} href="#/app/report" /><ListenButton text={`${t(c.status)}. ${headline} ${warn}`} /></div></div>
        <Beam small c={c} due={loan.due}><p>{t(c.cash ? 'bankMayAsk' : 'oRoom')}<strong>{rupees(c.cash || c.allowed - loan.due)}</strong></p></Beam>
      </section>

      <div className="desk desk-fill">
        <section className="panel"><MarketChart days={m.days} now={m.now} warnAt={c.warnAt} test={drop ? price : undefined} height={330} onDay={p => { setDrop(0); setDay(p); }} /></section>
        <section className="panel ticket">
          <h2>{t('whatIf')}</h2>
          <div className="slide"><div><label htmlFor="fall">{drop ? t('falls', { n: drop }) : t('todayPrice')}</label><strong>{rupees(price)}</strong></div>
            <input id="fall" className="range" type="range" min={0} max={35} value={drop} onChange={e => setDrop(+e.target.value)} aria-valuetext={t('falls', { n: drop })} style={{ '--at': drop / 35 } as object} /></div>
          <div className="acts">
            <h2>{t('whatDo')}</h2>
            <a href="#/app/pay"><HandCoins size={20} aria-hidden="true" /><span>{t('payPart')}<b>{c.cash ? rupees(c.cash) : t('nothingNow')}</b></span><CaretRight aria-hidden="true" /></a>
            <div><Coins size={20} aria-hidden="true" /><span>{t('addGold')}<b>{c.gold ? `${rupees(c.gold)}, ${t('aboutGrams', { n: (Math.ceil(c.goldGrams * 10) / 10).toFixed(1) })}` : t('nothingNow')}</b></span></div>
            <a href="#/app/letter"><Clock size={20} aria-hidden="true" /><span>{t('askTime')}<b>{t(c.cash ? 'readyLetter' : 'nothingNow')}</b></span><CaretRight aria-hidden="true" /></a>
          </div>
          <Button size="lg" variant="ghost" label={t('changePrice')} icon={<PencilSimple size={18} />} onClick={() => setEdit(true)} />
        </section>
      </div>
      <div className="bento-two"><Rings marks={marks} at={at} loan={loan} /><Days marks={marks} at={at} loan={loan} onAt={i => { const last = i >= marks.length - 1; pick(last ? null : i); setDrop(0); setDay(last ? null : marks[i].price); }} /></div>
      <p className="fine"><PriceNote /> {t('estimate')}{loan.business && ' ' + t('workNote')}</p>

      <div className="two">
        <section className="panel flush"><div className="head"><h2>{t('groupTitle')}</h2><Button className="big" size="lg" label={t('addPerson')} icon={<Plus size={18} weight="bold" />} href="#/app/add" /></div>
          <div className="scroll"><table className="tbl"><thead><tr><th>{t('oCustomer')}</th><th className="n">{t('oLoan')}</th><th>{t('oStatus')}</th><th /></tr></thead>
            <tbody>{s.loans.map(l => { const k = check(l, today); return (
              <tr key={l.id} aria-selected={l.id === loan.id}><td><button className="pick-row" aria-pressed={l.id === loan.id} onClick={() => { update(() => ({ active: l.id })); setDrop(0); top.current?.scrollIntoView({ behavior: calm() ? 'instant' : 'smooth' }); }}>{l.name}</button><Cover small c={k} due={l.due} /></td><td className="n">{rupees(l.due)}</td><td><StatusTag status={k.status} /></td>
                <td className="n"><Button size="lg" variant="ghost" isIconOnly label={`${t('remove')} ${l.name}`} icon={<Trash size={20} />} onClick={() => { if (confirm(`${t('remove')} ${l.name}?`)) update(x => { const loans = x.loans.filter(y => y.id !== l.id), keep = (r: { loanId: string }) => r.loanId !== l.id; return { loans, active: x.active === l.id ? loans[0]?.id ?? '' : x.active, payments: x.payments.filter(keep), items: x.items.filter(keep) }; }); }} /></td></tr>); })}</tbody></table></div>
          <p className="fine">{t('groupText')}</p>
        </section>
        <section className="panel flush"><h2>{t('itemsTitle')}</h2>
          {items.length ? <div className="scroll"><table className="tbl"><thead><tr><th>{t('piece')}</th><th className="n">{t('weight')}</th><th className="n">{t('goldValue')}</th></tr></thead>
            <tbody>{items.map(i => <tr key={i.id}><td>{i.name}</td><td className="n">{i.grams} {t('gram')}</td><td className="n"><Money n={goldValue(i.grams, loan.karat, price)} /></td></tr>)}</tbody>
            <tfoot><tr><td>{t('total')}</td><td className="n">{Math.round(items.reduce((a, i) => a + i.grams, 0) * 100) / 100} {t('gram')}</td><td className="n"><Money n={goldValue(items.reduce((a, i) => a + i.grams, 0), loan.karat, price)} /></td></tr></tfoot></table></div> : <p className="fine">{t('noItems')} <a href="#/app/pay">{t('itemAdd')}</a></p>}
        </section>
      </div>

      <section className="panel family"><div><h2>{t('shareT')}</h2><p>{t('shareX')}</p></div><div className="share-pick"><ShareBank /></div></section>

      <section className="panel family"><div><h2>{t('familyTitle')}</h2><p>{t('familyText')}</p></div>
        <div className="family-form">
          <TextInput size="lg" type="tel" inputMode="tel" label={t('phone')} value={s.family.phone} status={bad ? { type: 'error', message: t('badPhone') } : undefined} onChange={phone => { setBad(false); update(x => ({ family: { ...x.family, phone } })); }} />
          <Button className="big" size="lg" variant="primary" label={t('whatsapp')} icon={<WhatsappLogo size={22} weight="fill" />} onClick={tell} />
        </div></section>

      <Dialog isOpen={edit} onOpenChange={setEdit} width={460} padding={6}>
        <div className="ask"><h2>{t('goldPrice')}</h2>
          <Amount wide prefix="₹" label={t('close24')} value={s.price.close} onChange={v => v && update(x => ({ price: { ...x.price, close: v, manual: true } }))} />
          <Amount wide prefix="₹" label={t('avg24')} value={s.price.avg30} onChange={v => v && update(x => ({ price: { ...x.price, avg30: v, manual: true } }))} />
          <p className="fine">{t('lowerUsed')}</p><Button className="big" size="lg" variant="primary" label={t('save')} onClick={() => setEdit(false)} />{s.price.manual && <Button className="big" size="lg" label={t('useLive')} onClick={() => { goLive(); setEdit(false); }} />}</div>
      </Dialog>
    </>
  );
}
