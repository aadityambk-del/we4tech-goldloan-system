import { useMemo, useState } from 'react';
import { Pause, Play } from '@phosphor-icons/react';
import { rupees, useI18n } from '../lib/i18n';
import { change } from '../lib/market';
import { useMarket } from '../lib/prices';
import { useStore } from '../lib/store';
import { Change } from './Bits';
import { SourceTag } from './Source';

export function Ticker() {
  const { t } = useI18n(), s = useStore(), m = useMarket(), [on, setOn] = useState(true);
  const items = useMemo(() => {
    const d = m.all, c = change(d, 1).pct, p = m.price, y = d.map(x => x.close);
    return [...[24, 22, 20, 18].map(k => ({ n: `${k}K, 1 ${t('gram')}`, v: (p * k) / 24, c })), { n: `24K, 10 ${t('gram')}`, v: p * 10, c }, { n: `22K, 8 ${t('gram')}`, v: (p * 22) / 3, c },
      { n: t('avgShort'), v: s.price.avg30 }, { n: t('yearHigh'), v: Math.max(...y) }, { n: t('yearLow'), v: Math.min(...y) }] as { n: string; v: number; c?: number }[];
  }, [s.price, m.all, m.price, t]);
  const list = (hidden: boolean) => <ul aria-hidden={hidden || undefined}>{items.map(i => <li key={i.n}><span>{i.n}</span><b>{rupees(i.v)}</b>{i.c !== undefined && <Change pct={i.c} />}</li>)}</ul>;
  return (
    <div className="ticker" data-on={on}>
      <span className="ticker-tag"><SourceTag /></span>
      <div className="ticker-view"><div className="ticker-run">{list(false)}{list(true)}</div></div>
      <button onClick={() => setOn(!on)} aria-label={t(on ? 'pauseTicker' : 'playTicker')}>{on ? <Pause weight="fill" /> : <Play weight="fill" />}</button>
    </div>
  );
}
