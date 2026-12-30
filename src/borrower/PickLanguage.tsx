import { Logo, useSay } from '../Chrome';
import { LANGS, LANG_NAME, tr, useI18n } from '../lib/i18n';
/** Asked once, when someone opens a borrower link directly. */
export default function PickLanguage({ done }: { done: () => void }) {
  const { setLang } = useI18n(), say = useSay();
  return (
    <main className="pick"><Logo />
      <div>{LANGS.map(l => <button key={l} lang={l} onClick={() => { setLang(l); say(tr(l, 'brand') + '. ' + tr(l, 'isSafe'), l); done(); }}>{LANG_NAME[l]}</button>)}</div>
    </main>
  );
}
