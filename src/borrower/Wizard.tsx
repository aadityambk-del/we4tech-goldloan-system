import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { DateInput } from '@astryxdesign/core/DateInput';
import { TextInput } from '@astryxdesign/core/TextInput';
import { CalendarDots, Coins, House, PencilSimple, Plant } from '@phosphor-icons/react';
import { ListenButton } from '../Chrome';
import { useI18n, type Key } from '../lib/i18n';
import type { Loan } from '../lib/loan';
import { uid, update } from '../lib/store';
import { Amount, Choice, PaperReader } from './parts';

type Draft = Partial<Omit<Loan, 'bullet' | 'business'>> & { bullet?: boolean; business?: boolean };
const STEPS = ['scan', 'grams', 'karat', 'bullet', 'due', 'use', 'dates', 'name'] as const;

export function Wizard({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const [i, setI] = useState(0), [d, setD] = useState<Draft>({}), [note, setNote] = useState<Key | null>(null), [err, setErr] = useState(false);
  const step = STEPS[i], put = (x: Draft) => { setErr(false); setD(v => ({ ...v, ...x })); };
  const title: Record<(typeof STEPS)[number], Key> = { scan: 'wStart', grams: 'qGrams', karat: 'qKarat', bullet: 'qBullet', due: d.bullet ? 'qDueEnd' : 'qDueNow', use: 'qUse', dates: 'qDates', name: 'qName' };
  const ok = { scan: true, grams: !!d.grams, karat: !!d.karat, bullet: d.bullet !== undefined, due: !!d.due, use: d.business !== undefined, dates: true, name: !!d.name?.trim() }[step];
  const next = () => {
    if (!ok) { setErr(true); return; }
    if (i < STEPS.length - 1) { setI(i + 1); return; }
    const loan: Loan = { id: uid(), name: d.name!.trim(), lender: d.lender?.trim() ?? '', grams: d.grams!, karat: d.karat!, due: d.due!, bullet: d.bullet!, business: d.business!, start: d.start ?? '', end: d.end ?? '' };
    update(s => ({ loans: [...s.loans, loan], active: loan.id })); onDone();
  };
  return (
    <section className="wizard">
      <progress max={STEPS.length} value={i + 1} aria-label={`${i + 1} / ${STEPS.length}`} />
      <div className="wizard-step" key={step}>
        <div className="head"><h1>{t(title[step])}</h1><ListenButton text={t(title[step])} /></div>
        {note && i === 1 && <p className="note" role="status">{t(note)}</p>}
        {step === 'scan' && (
          <PaperReader photoLabel={t('wPhoto')} onFound={(f, good) => { put({ grams: f.grams, karat: f.karat, due: f.amount, start: f.start, end: f.end }); setNote(good ? 'readOk' : 'readFail'); setI(1); }}>
            <Button className="big" size="lg" label={t('wType')} icon={<PencilSimple size={20} weight="fill" />} onClick={() => setI(1)} />
          </PaperReader>
        )}
        {step === 'grams' && <Amount wide label={t('qGrams')} value={d.grams} onChange={grams => put({ grams })} unit={t('gram')} step={0.5} />}
        {step === 'karat' && <Choice label={t('qKarat')} value={d.karat ? String(d.karat) : undefined} onChange={v => put({ karat: +v })} options={['24', '22', '20', '18'].map(v => ({ value: v, label: v + 'K' }))} />}
        {step === 'bullet' && <Choice label={t('qBullet')} value={d.bullet === undefined ? undefined : d.bullet ? 'y' : 'n'} onChange={v => put({ bullet: v === 'y' })} options={[{ value: 'y', label: t('bulletYes'), icon: <Coins weight="regular" /> }, { value: 'n', label: t('bulletNo'), icon: <CalendarDots weight="regular" /> }]} />}
        {step === 'due' && <Amount wide label={t(title.due)} value={d.due} onChange={due => put({ due })} prefix="₹" step={1000} />}
        {step === 'use' && <><Choice label={t('qUse')} value={d.business === undefined ? undefined : d.business ? 'w' : 'h'} onChange={v => put({ business: v === 'w' })} options={[{ value: 'h', label: t('useHome'), icon: <House weight="regular" /> }, { value: 'w', label: t('useWork'), icon: <Plant weight="regular" /> }]} />{d.business && <p className="note">{t('workNote')}</p>}</>}
        {step === 'dates' && <div className="fields"><DateInput size="lg" label={t('startDate')} value={d.start as never} onChange={start => put({ start })} /><DateInput size="lg" label={t('endDate')} value={d.end as never} onChange={end => put({ end })} /></div>}
        {step === 'name' && <div className="fields"><TextInput size="lg" label={t('name')} value={d.name ?? ''} onChange={name => put({ name })} onEnter={next} /><TextInput size="lg" label={t('bank')} value={d.lender ?? ''} onChange={lender => put({ lender })} onEnter={next} /></div>}
        {err && <p className="error" role="alert">{t(step === 'grams' || step === 'due' ? 'fillThis' : title[step])}</p>}
      </div>
      <div className="wizard-foot">
        <Button className="big" size="lg" label={t('back')} onClick={() => (i ? setI(i - 1) : onDone())} />
        {i > 0 && <Button className="big" size="lg" variant="primary" label={t(i === STEPS.length - 1 ? 'seeResult' : 'next')} onClick={next} />}
      </div>
    </section>
  );
}
