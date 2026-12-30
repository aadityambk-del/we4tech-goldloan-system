import { useEffect, useRef } from 'react';
import { LangPicker, Logo, ModeButton } from './Chrome';
import { Deep } from './Deep';
import { AccountButton, SaveNote } from './account/Account';
import { onProgress, useActive } from './lib/flow';
import { useI18n, type Key } from './lib/i18n';

export const RBI = 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12859';
/** Each top tab covers one or more parts of the page, in scroll order. */
const TOP: { label: Key; tabs: string[] }[] = [
  { label: 'navMarket', tabs: ['market'] }, { label: 'navGold', tabs: ['app', 'app/pay', 'app/return'] }, { label: 'navBefore', tabs: ['app/new'] }, { label: 'navNotice', tabs: ['app/letter'] },
];
export function SiteNav() {
  const { t } = useI18n(), active = useActive(), nav = useRef<HTMLElement>(null);
  // The line under the open tab fills as you scroll through it.
  useEffect(() => onProgress((tab, p) => nav.current?.querySelectorAll<HTMLElement>('i').forEach((line, n) => {
    const tabs = TOP[n].tabs, i = tabs.indexOf(tab); line.style.transform = `scaleX(${i < 0 ? 0 : (i + p) / tabs.length})`;
  })), []);
  return (
    <header className="nav"><div className="wrap">
      <Logo />
      <nav ref={nav} aria-label={t('brand')}>{TOP.map(({ label, tabs }) => <a key={label} href={'#/' + tabs[0]} aria-current={tabs.includes(active) ? 'page' : undefined}>{t(label)}<i aria-hidden="true" /></a>)}<a className="nav-report" href="#/app/report">{t('navReport')}</a><a className="nav-office" href="#/office">{t('office')}</a></nav>
      <div className="row"><LangPicker /><ModeButton /><AccountButton /></div><SaveNote />
    </div></header>
  );
}
/** The top bar of the bank and government page. */
export function OfficeNav() {
  const { t } = useI18n();
  return <header className="nav"><div className="wrap"><Logo /><p className="nav-title">{t('office')}</p><div className="row"><LangPicker /><ModeButton /><AccountButton /></div><SaveNote /></div></header>;
}
export function SiteFoot({ charts }: { charts?: boolean }) {
  const { t } = useI18n();
  return (
    <Deep className="foot"><footer className="wrap">
      <div><Logo /><p>{t('disclaimer')}</p><p>{t('estimate')}</p></div>
      <nav aria-label={t('brand')}>{TOP.map(({ label, tabs }) => <a key={label} href={'#/' + tabs[0]}>{t(label)}</a>)}<a href="#/office">{t('office')}</a></nav>
      <div><h2>{t('ftSrc')}</h2><a href={RBI} target="_blank" rel="noreferrer">{t('ftRules')}</a><a href="https://gold-api.com" target="_blank" rel="noreferrer">gold-api.com</a><a href="https://github.com/fawazahmed0/exchange-api" target="_blank" rel="noreferrer">currency-api</a>
        {charts && <><a href="https://www.tradingview.com/" target="_blank" rel="noreferrer">TradingView Lightweight Charts™</a><a href="https://commons.wikimedia.org/wiki/File:Traditional_goldsmith_engraving_a_ring,_Goa,_India.jpg" target="_blank" rel="noreferrer">{t('ftPhoto')}</a></>}</div>
    </footer></Deep>
  );
}
