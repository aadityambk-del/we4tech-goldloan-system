import { ArrowSquareOut } from '@phosphor-icons/react';
import { Gate } from '../account/Account';
import { SignBox } from '../account/SignIn';
import { Deep } from '../Deep';
import { BookDemo } from '../landing/BookDemo';
import { LANG_NAME, rupees, tr, useI18n, type Key } from '../lib/i18n';
import { useSession } from '../lib/store';
import { Book, EXAMPLE, statusAt } from '../market/Book';
import { OfficeNav, RBI, SiteFoot } from '../SiteNav';

const DROP = 10, SETS = [0, 1, 2].map(n => EXAMPLE.slice(n * 60, n * 60 + 60).map(m => ({ ...m, cushion: m.cushion + [-0.05, 0, 0.06][n] })));
/** What the bank and government page shows before anyone signs in: what it does, how data is handled, and what is still missing. */
export default function Front() {
  const { t } = useI18n(), { user } = useSession();
  const list = (keys: Key[]) => <ul className="front-list">{keys.map(k => <li key={k}>{t(k)}</li>)}</ul>;
  return (
    <div className="flow"><OfficeNav />
      <main className="front">
        <Deep className="front-top"><div className="wrap"><section className="front-words"><h1>{t('opT')}</h1><p>{t('opX')}</p><BookDemo id="front-drop" /></section>{user ? <Gate staff /> : <SignBox staff />}</div></Deep>
        <section className="wrap front-two">
          <div><h2>{t('opBank')}</h2>{list(['ob1', 'ob2', 'ob3'])}
            <div className="front-view"><p className="mo-tag">{t('exMsg')}</p>{(['hi', 'en'] as const).map(l => <p className="front-msg" key={l} lang={l}><small>{LANG_NAME[l]}</small>{tr(l, 'oWarnIf', { name: tr(l, 'exName'), n: DROP, amt: rupees(3200), bank: tr(l, 'exBank') })}</p>)}</div></div>
          <div><h2>{t('opGov')}</h2>{list(['og1', 'og2', 'og3'])}
            <div className="front-view"><p className="mo-tag">{t('exDist', { n: DROP })}</p>{SETS.map((m, i) => <div className="front-dist" key={i}><b>{t('oDistrict')} {'ABC'[i]}</b><Book small height={76} marks={m} drop={DROP} /><span>{Math.round((m.filter(x => statusAt(x.cushion, DROP) === 'act').length / m.length) * 100)}%</span></div>)}</div></div>
        </section>
        <section className="front-data"><div className="wrap"><h2>{t('opData')}</h2><dl>{([['od1', 'od1x'], ['od2', 'od2x'], ['od3', 'od3x'], ['od4', 'od4x']] as [Key, Key][]).map(([a, b]) => <div key={a}><dt>{t(a)}</dt><dd>{t(b)}</dd></div>)}</dl><a className="more" href={RBI} target="_blank" rel="noreferrer">{t('rightsSource')} <ArrowSquareOut aria-hidden="true" /></a></div></section>
        <section className="wrap front-todo"><div><h2>{t('opTodo')}</h2><p>{t('opTodoX')}</p></div>{list(['or1', 'or2', 'or3', 'or4'])}</section>
      </main><SiteFoot />
    </div>
  );
}
