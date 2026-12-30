import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { CheckCircle, SpeakerHigh } from '@phosphor-icons/react';
import { useSay } from '../Chrome';
import { LANGS, LANG_NAME, rupees, tr, useI18n, type Lang } from '../lib/i18n';
import { calm } from '../lib/motion';
import { examplePaper } from '../lib/scan';
import { useSpeaking } from '../lib/voice';
import { StatusTag } from '../StatusTag';
import { Story } from './Story';

/** True once the element has been well in view. */
function useSeen<T extends Element>() {
  const ref = useRef<T>(null), [seen, set] = useState(calm);
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { set(true); o.disconnect(); } }, { threshold: 0.45 }); o.observe(ref.current!); return () => o.disconnect(); }, []);
  return [ref, seen] as const;
}

/** A drawing of a loan slip. Each figure lights up as the reading line passes it, and lands in the form at that moment. */
function Scan() {
  const { t } = useI18n(), [ref, on] = useSeen<HTMLDivElement>(), slip = useMemo(() => examplePaper().toDataURL(), []);
  const rows = [{ k: t('weight'), v: `9 ${t('gram')}`, y: 38, w: 44, at: 0.5 }, { k: t('purity'), v: '22K', y: 45.6, w: 26, at: 0.62 }, { k: t('toRepay'), v: rupees(75000), y: 68.4, w: 66, at: 1.02 }];
  return (
    <section className="wrap act-row"><div className="act-words"><h2>{t('lScan')}</h2><p>{t('lScanX')}</p><Button size="lg" className="big" label={t('wStart')} href="#/app/add" /></div>
      <div className="scan" ref={ref} data-on={on}>
        <div className="slip"><img src={slip} alt="" width={900} height={1080} />{rows.map(r => <i key={r.y} style={{ top: r.y + '%', width: r.w + '%', transitionDelay: r.at + 's' }} />)}<b aria-hidden="true" /></div>
        <dl>{rows.map(r => <div key={r.y} style={{ transitionDelay: r.at + 0.08 + 's' }}><dt>{r.k}</dt><dd>{r.v}<CheckCircle weight="fill" aria-hidden="true" /></dd></div>)}<div className="scan-end"><StatusTag status="safe" big /><p>{t('safeSay')}</p></div></dl>
      </div>
    </section>
  );
}

function Voices() {
  const { t, lang, setLang } = useI18n(), say = useSay(), speaking = useSpeaking();
  return (
    <section className="wrap voices"><div className="act-words"><h2>{t('lAsk')}</h2><p>{t('lAskX')}</p></div>
      <div>{LANGS.map(l => (
        <button key={l} lang={l} aria-pressed={lang === l} data-speaking={speaking && lang === l} onClick={() => { setLang(l); say(tr(l, 'isSafe') + ' ' + tr(l, 'safeSay'), l); }}>
          <span>{tr(l, 'isSafe')}</span><small>{LANG_NAME[l]}</small><span className="wave" aria-hidden="true"><SpeakerHigh size={26} />{[0, 1, 2, 3, 4].map(i => <i key={i} />)}</span>
        </button>))}</div>
    </section>
  );
}

export function Landing() {
  return <div className="land"><Story /><Scan /><Voices /></div>;
}
