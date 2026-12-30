import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { ArrowSquareOut, CheckCircle, Plus, SpeakerHigh } from '@phosphor-icons/react';
import { useSay } from '../Chrome';
import { Deep } from '../Deep';
import { LANGS, LANG_NAME, rupees, tr, useI18n } from '../lib/i18n';
import { calm } from '../lib/motion';
import { examplePaper } from '../lib/scan';
import { useSpeaking } from '../lib/voice';
import { RBI } from '../SiteNav';
import { StatusTag } from '../StatusTag';
import { BookDemo } from './BookDemo';
import { Hero } from './Hero';
import { Moments } from './Moments';
import { Story } from './Story';

const PHOTO = (w: number) => `https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Traditional_goldsmith_engraving_a_ring%2C_Goa%2C_India.jpg/${w}px-Traditional_goldsmith_engraving_a_ring%2C_Goa%2C_India.jpg`;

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
    <section className="scan-band"><div className="wrap">
      <div className="scan" ref={ref} data-on={on}>
        <div className="slip"><img src={slip} alt="" width={900} height={1080} />{rows.map(r => <i key={r.y} style={{ top: r.y + '%', width: r.w + '%', transitionDelay: r.at + 's' }} />)}<b aria-hidden="true" /></div>
        <div className="scan-words"><h2>{t('lScan')}</h2><p>{t('lScanX')}</p>
          <dl>{rows.map(r => <div key={r.y} style={{ transitionDelay: r.at + 0.08 + 's' }}><dt>{r.k}</dt><dd>{r.v}<CheckCircle weight="fill" aria-hidden="true" /></dd></div>)}</dl>
          <div className="scan-end"><StatusTag status="safe" big /><p>{t('safeSay')}</p></div>
          <Button size="lg" className="big" label={t('wStart')} href="#/app/add" /></div>
      </div>
    </div></section>
  );
}

function Voices() {
  const { t, lang, setLang } = useI18n(), say = useSay(), speaking = useSpeaking();
  return (
    <section className="wrap voices"><div className="voices-head"><h2>{t('lAsk')}</h2><p>{t('lAskX')}</p>
      <img className="voices-photo" loading="lazy" src={PHOTO(960)} width={4032} height={2268} alt={t('hPhoto')} onError={e => { e.currentTarget.hidden = true; }} /></div>
      <div>{LANGS.map(l => (
        <button key={l} lang={l} aria-pressed={lang === l} data-speaking={speaking && lang === l} onClick={() => { setLang(l); say(tr(l, 'isSafe') + ' ' + tr(l, 'safeSay'), l); }}>
          <span>{tr(l, 'isSafe')}</span><small>{LANG_NAME[l]}</small><span className="wave" aria-hidden="true"><SpeakerHigh size={26} />{[0, 1, 2, 3, 4].map(i => <i key={i} />)}</span>
        </button>))}</div>
    </section>
  );
}

function Banks() {
  const { t } = useI18n();
  return <Deep className="banks"><section className="wrap"><div className="banks-head"><h2>{t('bkTitle')}</h2><div><p>{t('bkText')}</p><Button size="lg" className="big" label={t('bkMore')} href="#/office" /></div></div><BookDemo id="demo-drop" /></section></Deep>;
}

function Rules() {
  const { t } = useI18n();
  return (
    <section className="wrap rights"><h2>{t('rightsTitle')}</h2>
      <dl>{([['rf1', 'r1'], ['rf2', 'r2'], ['rf3', 'r3']] as const).map(([f, r]) => <div key={r}><dt>{t(f)}</dt><dd>{t(r)}</dd></div>)}</dl>
      <a className="more" href={RBI} target="_blank" rel="noreferrer">{t('rightsSource')} <ArrowSquareOut aria-hidden="true" /></a>
      <div className="faq"><h2>{t('faqT')}</h2><div>{([['fq1', 'fa1'], ['fq2', 'fa2'], ['fq3', 'fa3'], ['fq4', 'fa4']] as const).map(([q, a]) => <details key={q}><summary>{t(q)}<Plus aria-hidden="true" /></summary><p>{t(a)}</p></details>)}</div></div>
    </section>
  );
}

export function Landing() {
  return <div className="land"><Hero /><Story /><Scan /><Moments /><Voices /><Banks /><Rules /></div>;
}
