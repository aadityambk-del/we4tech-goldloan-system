import { CheckCircle, HandPalm, Warning } from '@phosphor-icons/react';
import { useI18n } from './lib/i18n';
import type { Status } from './lib/loan';
const ICON = { safe: CheckCircle, careful: Warning, act: HandPalm };
export function StatusTag({ status, big }: { status: Status; big?: boolean }) {
  const { t } = useI18n(), I = ICON[status];
  return <span className={'status' + (big ? ' status-big' : '')} data-status={status}><I weight="fill" aria-hidden="true" />{t(status)}</span>;
}
