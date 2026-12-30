import { fmtDate, useI18n } from '../lib/i18n';
import { useMarket } from '../lib/prices';

const KEYS = { live: 'liveTag', saved: 'savedTag', own: 'ownPrice' } as const;
/** Says whether the price beside it is live, saved or typed in. */
export function SourceTag() { const { t } = useI18n(), { source } = useMarket(); return <em className="src" data-source={source}>{t(KEYS[source])}</em>; }
export function PriceNote() {
  const { t, lang } = useI18n(), m = useMarket();
  const time = m.at && new Date(m.at).toLocaleTimeString(lang + '-IN-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
  return <>{m.source === 'live' ? t('updatedAt', { time: time! }) + ' ' : m.source === 'saved' ? t('savedNote', { date: fmtDate(m.last, lang) }) + ' ' : ''}{t('liveNote')}</>;
}
