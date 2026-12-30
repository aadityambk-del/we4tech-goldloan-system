import { Selector } from '@astryxdesign/core/Selector';
import { Bank } from '@phosphor-icons/react';
import { useI18n } from '../lib/i18n';
import { update, useLoan, useSession } from '../lib/store';

/** The owner decides which bank, if any, may see this loan. */
export function ShareBank() {
  const { t } = useI18n(), { banks } = useSession(), loan = useLoan();
  const pick = (v: string | null) => v && update(x => ({ loans: x.loans.map(l => (l.id === loan.id ? { ...l, bankId: v === 'no' ? undefined : v } : l)) }));
  return banks.length ? <Selector size="lg" width="100%" label={t('orgBank')} startIcon={<Bank size={20} />} value={loan.bankId ?? 'no'} onChange={pick} options={[{ value: 'no', label: t('shareNo') }, ...banks.map(b => ({ value: b.id, label: b.name }))]} /> : <p className="note">{t('shareNone')}</p>;
}
