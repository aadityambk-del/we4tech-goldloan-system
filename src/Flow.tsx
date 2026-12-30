import { lazy, Suspense, useRef } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { useFlow } from './lib/flow';
import { useI18n, type Key } from './lib/i18n';
import { Deep } from './Deep';
import { Landing } from './landing/Landing';
import { SiteFoot, SiteNav } from './SiteNav';

const Home = lazy(() => import('./home/Home').then(m => ({ default: m.Home })));
const Borrower = lazy(() => import('./borrower/Borrower'));

/** Opens the borrower's own part of the site. */
function Chapter({ title, text }: { title: Key; text: Key }) {
  const { t } = useI18n();
  return <div className="chapter"><div className="wrap"><h2>{t(title)}</h2><p>{t(text)}</p></div></div>;
}
function End() {
  const { t } = useI18n();
  return <Deep className="last"><section className="wrap"><h2>{t('lEnd')}</h2><div className="row"><Button size="lg" variant="primary" className="big" label={t('checkLoan')} href="#/app" /><Button size="lg" className="big" label={t('toMarket')} href="#/market" /></div></section></Deep>;
}
/** The borrower's site as one page. Scrolling moves through the tabs; the tabs are shortcuts into it. */
export function Flow() {
  const root = useRef<HTMLDivElement>(null);
  useFlow(root);
  return (
    <div className="flow" ref={root}>
      <SiteNav />
      <main>
        <section data-tab="" tabIndex={-1}><Landing /></section>
        <Suspense fallback={null}><section data-tab="market" tabIndex={-1}><Home /></section></Suspense>
        <Suspense fallback={null}><Chapter title="isSafe" text="chAppX" /><Borrower /><End /></Suspense>
      </main>
      <SiteFoot charts />
    </div>
  );
}
