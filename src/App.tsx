import { lazy, Suspense, useEffect, useState } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { tarajuTheme } from './theme';
import { I18nProvider, useI18n } from './lib/i18n';
import { transition } from './lib/motion';
import { setActive, tabOf, viewOf } from './lib/flow';
import { hush } from './lib/voice';
import { Flow } from './Flow';
import { OfficeNav, SiteNav } from './SiteNav';
import { Gate } from './account/Account';
import { SignIn } from './account/SignIn';
import { useLoan, useSession } from './lib/store';

const Wizard = lazy(() => import('./borrower/Wizard').then(m => ({ default: m.Wizard })));
const Report = lazy(() => import('./report/Report'));
const PickLanguage = lazy(() => import('./borrower/PickLanguage'));

const office = () => import('./office/Office'), Office = lazy(office);

/** The borrower's site is one long page. Adding a loan, the report, and the bank and government portal, are screens of their own. */
function Views() {
  const { mode } = useI18n(), { ready, user } = useSession(), loan = useLoan();
  const [view, setView] = useState(() => viewOf(location.hash)), [ask, setAsk] = useState(() => location.hash.startsWith('#/app') && !localStorage.getItem('taraju.picked'));
  useEffect(() => {
    if (!ask) localStorage.setItem('taraju.picked', '1');
    const f = () => { const v = viewOf(location.hash); if (v === view && v !== 'office') return; hush(); transition(() => { setView(v); setActive(tabOf(location.hash)); scrollTo(0, 0); }); };
    const soon = setTimeout(office, 2500); // so the portal opens without a wait
    addEventListener('hashchange', f); return () => { clearTimeout(soon); removeEventListener('hashchange', f); };
  }, [view, ask]);
  // Once signed in, the window gives way to the person's own side of the site.
  useEffect(() => { if (view === 'sign' && user) location.replace(user.role === 'user' ? '#/app' : '#/office'); }, [view, user]);
  const page = () => {
    if (view === 'flow') return <Flow />;
    if (!ready || (view === 'sign' && user)) return <div className="loading" />;
    if (view === 'office') return user && user.role !== 'user' ? <Office /> : <div className="flow"><OfficeNav />{user ? <main className="body"><Gate staff /></main> : <SignIn staff />}</div>;
    if (!user) return <div className="flow"><SiteNav /><SignIn start={location.hash === '#/signup' ? 'up' : 'in'} /></div>;
    if (view === 'report' && user.role === 'user' && loan) return <Report />;
    return <div className="flow"><SiteNav /><main className="body">{view === 'add' && user.role === 'user' ? <Wizard onDone={() => { location.hash = '#/app'; }} /> : <Gate />}</main></div>;
  };
  return (
    <Theme theme={tarajuTheme} mode={mode}>
      <Suspense fallback={<div className="loading" />}>
        {ask ? <PickLanguage done={() => setAsk(false)} /> : page()}
      </Suspense>
    </Theme>
  );
}
export function App() {
  return <I18nProvider><Views /></I18nProvider>;
}
