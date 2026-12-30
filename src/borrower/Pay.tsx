import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useToast } from '@astryxdesign/core/Toast';
import { BellRinging, CheckCircle, HandCoins, Trash } from '@phosphor-icons/react';
import { ListenButton } from '../Chrome';
import { fmtDate, rupees, useI18n } from '../lib/i18n';
import { check, priceUsed } from '../lib/loan';
import { uid, update, useLoan, useStore } from '../lib/store';
import { Money } from '../market/Bits';
import { StatusTag } from '../StatusTag';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { calm } from '../lib/motion';
import { ShareBank } from './ShareBank';
import { Amount, PhotoButton, usePhoto } from './parts';

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

function reminder(title: string) {
  const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0);
  const p = (n: number) => String(n).padStart(2, '0');
  const at = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T0900`;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Taraju//EN', 'BEGIN:VEVENT', `UID:${uid()}@taraju`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${at}00`, 'DURATION:PT15M', 'RRULE:FREQ=MONTHLY', `SUMMARY:${title.replace(/([,;\\])/g, '\\$1')}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Taraju', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'taraju-reminder.ics'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export function Pay() {
  const { t, lang } = useI18n(), s = useStore(), loan = useLoan(), toast = useToast();
  const [monthly, setMonthly] = useState(2000), [months, setMonths] = useState(6);
  const [amt, setAmt] = useState<number>(), [name, setName] = useState(''), [grams, setGrams] = useState<number>(), [err, setErr] = useState('');
  const rec = usePhoto(), pic = usePhoto();
  const price = priceUsed(s.price), now = check(loan, price), path = Array.from({ length: months + 1 }, (_, m) => ({ m, due: Math.max(0, loan.due - monthly * m) }));
  const then = check({ ...loan, due: Math.max(0, loan.due - monthly * months) }, price);
  const pct = (n: number) => Math.max(0, Math.floor(n * 100));
  const a = now.cash ? t('planPast', { amt: rupees(now.cash) }) : t('planNow', { pct: pct(now.cushion) });
  const b = then.cash ? t('planStill', { n: months, amt: rupees(then.cash) }) : t('planAfter', { n: months, pct: pct(then.cushion) });
  const plan = s.plans.filter(p => p.loanId === loan.id).at(-1), paid = s.payments.filter(p => p.loanId === loan.id), items = s.items.filter(p => p.loanId === loan.id);
  const save = (fn: Parameters<typeof update>[0]) => { if (update(fn)) return true; toast({ body: t('readFail') }); return false; };
  return (
    <>
      <section className="panel plan"><div>
        <div className="head"><h1>{t('planTitle')}</h1><ListenButton text={`${a} ${b}`} /></div>
        <p className="lead" aria-live="polite">{a} <b>{b}</b></p>
        <div className="pair"><Amount label={t('everyMonth')} prefix="₹" value={monthly} step={500} onChange={v => setMonthly(Math.min(v ?? 0, loan.due))} /><Amount label={t('months')} value={months} step={1} onChange={v => setMonths(Math.min(60, Math.round(v ?? 0)))} /></div>
        <div className="row">
          {!loan.bankId ? <div className="plan-share"><p className="fine">{t('shareFirst')}</p><ShareBank /></div> : plan ? <p className={'note' + (plan.agreed ? ' note-good' : '')} role="status"><CheckCircle weight="fill" aria-hidden="true" /> {t(plan.agreed ? 'planOk' : 'planSent')} {t('oPlanLine', { amt: rupees(plan.monthly), n: plan.months })}</p>
            : <Button className="big" size="lg" variant="primary" isDisabled={!monthly || !months} label={t('planAsk')} icon={<HandCoins size={20} weight="fill" />} onClick={() => { const id = uid(); update(x => ({ plans: [...x.plans, { id, loanId: loan.id, name: loan.name, monthly, months, agreed: false }] })); }} />}
          <Button className="big" size="lg" label={t('remindBtn')} icon={<BellRinging size={20} weight="fill" />} tooltip={t('remindText')} onClick={() => reminder(`${t('payPart')}: ${rupees(monthly)}`)} />
        </div>
        <p className="fine">{t('interestNote')} {t('estimate')}</p>
        </div>
        <div>
          <dl className="kpis"><div><dt>{t('loanLeft')}</dt><dd><Money n={then.allowed && path[path.length - 1].due} /></dd></div><div><dt>{t('oStatus')}</dt><dd><StatusTag status={then.status} /></dd></div></dl>
          <div className="plot" role="img" aria-label={`${a} ${b}`}><ResponsiveContainer width="100%" height="100%"><AreaChart data={path} margin={{ top: 22, right: 8, left: 4, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="m" type="number" domain={[0, 'dataMax']} allowDecimals={false} stroke="var(--ink-soft)" tickLine={false} axisLine={false} />
            <YAxis width={70} domain={[0, Math.ceil(Math.max(loan.due, now.allowed) / 25000) * 25000]} tickFormatter={rupees} stroke="var(--ink-soft)" tickLine={false} axisLine={false} />
            <Tooltip formatter={v => [rupees(Number(v)), t('loanLeft')]} labelFormatter={m => `${t('months')}: ${m}`} contentStyle={{ background: 'var(--sheet)', borderColor: 'var(--line)', borderRadius: 8 }} />
            <Area dataKey="due" type="stepAfter" stroke="var(--loan)" strokeWidth={2} fill="var(--loan)" fillOpacity={0.14} isAnimationActive={!calm()} animationDuration={500} />
            <ReferenceLine y={now.allowed} stroke="var(--down)" strokeDasharray="6 5" label={{ value: `${t('loanLimit')} ${rupees(now.allowed)}`, position: 'insideTopRight', dy: -20, fill: 'var(--act)', fontSize: 12 }} />
          </AreaChart></ResponsiveContainer></div>
        </div>
      </section>

      <div className="two">
        <section className="panel">
          <h2>{t('receipts')}</h2>
          <div className="stack"><Amount wide label={t('amount')} prefix="₹" value={amt} onChange={v => { setErr(''); setAmt(v); }} />
            <PhotoButton label={t('receiptPhoto')} done={!!rec.photo} onFile={rec.take} />
            {err === 'pay' && <p className="error" role="alert">{t('fillThis')}</p>}
            <Button className="big" size="lg" variant="primary" label={t('receiptAdd')} onClick={() => { if (!amt) { setErr('pay'); return; } const id = uid(); if (save(x => ({ payments: [{ id, loanId: loan.id, date: today(), amount: amt, photo: rec.photo }, ...x.payments] }))) { setAmt(undefined); rec.clear(); } }} /></div>
          {paid.length ? <ul className="records">{paid.map(p => <li key={p.id}>{p.photo && <img src={p.photo} alt={t('receiptPhoto')} />}<span><b>{rupees(p.amount)}</b>{fmtDate(p.date, lang)}</span><Button variant="ghost" size="lg" isIconOnly label={t('remove')} icon={<Trash size={22} />} onClick={() => update(x => ({ payments: x.payments.filter(y => y.id !== p.id) }))} /></li>)}</ul> : <p className="fine">{t('noPayments')}</p>}
        </section>
        <section className="panel">
          <h2>{t('itemsTitle')}</h2>
          <div className="stack"><TextInput size="lg" label={t('itemName')} value={name} onChange={v => { setErr(''); setName(v); }} />
            <Amount wide label={t('weightNow')} unit={t('gram')} value={grams} onChange={v => { setErr(''); setGrams(v); }} />
            <PhotoButton label={t('itemPhoto')} done={!!pic.photo} onFile={pic.take} />
            {err === 'item' && <p className="error" role="alert">{name.trim() ? t('fillThis') : t('itemName')}</p>}
            <Button className="big" size="lg" variant="primary" label={t('itemAdd')} onClick={() => { if (!grams || !name.trim()) { setErr('item'); return; } const id = uid(); if (save(x => ({ items: [...x.items, { id, loanId: loan.id, name: name.trim(), grams, photo: pic.photo }] }))) { setName(''); setGrams(undefined); pic.clear(); } }} /></div>
          {items.length ? <ul className="records">{items.map(p => <li key={p.id}>{p.photo && <img src={p.photo} alt={p.name} />}<span><b>{p.name}</b>{p.grams} {t('gram')}</span><Button variant="ghost" size="lg" isIconOnly label={`${t('remove')} ${p.name}`} icon={<Trash size={22} />} onClick={() => update(x => ({ items: x.items.filter(y => y.id !== p.id) }))} /></li>)}</ul> : <p className="fine">{t('noItems')}</p>}
        </section>
      </div>
    </>
  );
}
