import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Theme } from '@astryxdesign/core/theme';
import { useToast } from '@astryxdesign/core/Toast';
import { tarajuTheme } from '../theme';
import { ArrowLeft, Printer, ShareNetwork } from '@phosphor-icons/react';
import { ListenButton, Logo } from '../Chrome';
import { fmtDate, rupees, tr, useI18n, type Key } from '../lib/i18n';
import { useMarket } from '../lib/prices';
import { getState, useLoan } from '../lib/store';
import { RBI } from '../SiteNav';
import { StatusTag } from '../StatusTag';
import { Cover } from '../market/Cover';
import { CoverChart, StressTable } from './Charts';
import { buildReport } from './data';

const pct = (n: number, d = 1) => (n * 100).toFixed(d) + '%';
const Rows = ({ rows }: { rows: [string, ReactNode][] }) => <dl className="rep-rows">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;

/** One file that opens anywhere, with its charts and styles inside it. */
function asFile(el: HTMLElement, name: string, lang: string) {
  const css = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch { return []; } }).filter(r => !(r instanceof CSSFontFaceRule)).map(r => r.cssText).join('\n').replace(/<\//g, '<\\/');
  const copy = el.cloneNode(true) as HTMLElement; copy.querySelectorAll('.listen').forEach(x => x.remove());
  const html = `<!doctype html><html lang="${lang}" data-mode="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name}</title><style>${css}</style></head><body><main class="rep-desk">${copy.outerHTML}</main></body></html>`;
  return new File([html], name + '.html', { type: 'text/html' });
}

export default function Report() {
  const { t, lang } = useI18n(), toast = useToast(), loan = useLoan(), paper = useRef<HTMLElement>(null);
  const market = useMarket(), [m] = useState(market), live = useRef<number>(null), [r] = useState(() => buildReport(getState(), loan, new Date(), m.days)), { c } = r;
  if (live.current === null && market.source === 'live') live.current = market.price; // the first live price, even if it lands just after the report opens
  const zone = new Intl.DateTimeFormat('en-IN', { timeZoneName: 'short' }).formatToParts(r.at).find(p => p.type === 'timeZoneName')?.value ?? '';
  const stamp = (l: string) => r.at.toLocaleString(l + '-IN-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' }) + ' ' + zone;
  const file = `Taraju-${(loan.name || 'report').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')}-${r.day}`;
  useEffect(() => { const was = document.title; document.title = file; return () => { document.title = was; }; }, [file]);
  const say = c.status === 'act' ? t('actSay', { amt: rupees(c.cash) }) : t(c.status === 'safe' ? 'safeSay' : 'carefulSay');
  const ask = t(({ safe: 'repSafe', careful: 'repCareful', act: 'repAct' } as const)[c.status], { amt: rupees(c.status === 'act' ? c.cash : r.toMargin) });
  const send = async () => {
    const f = asFile(paper.current!, file, lang);
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: t('repTitle') }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast({ body: t('repSaved') });
  };
  const en = (k: Key) => tr('en', k), status = { safe: 'Within limit', careful: 'Within limit, margin under 10%', act: 'Over limit' }[c.status];
  const band = loan.business ? 'Income-generating loan: lender’s policy, 75% assumed' : !loan.start || loan.start < '2026-04-01' ? 'Taken before 1 April 2026 or date not given: 75%' : 'Consumption loan, by total amount: 85% to ₹2.5 lakh, 80% to ₹5 lakh, 75% above';
  return (
    <div className="flow rep-page">
      <style>{`@page { size: A4; margin: 13mm 13mm 17mm; @bottom-left { content: "Taraju   ${r.number}   ${stamp('en')}"; font: 8pt sans-serif; color: GrayText; } @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 8pt sans-serif; color: GrayText; } }`}</style>
      <header className="nav"><div className="wrap"><Button size="lg" variant="ghost" label={t('repBack')} icon={<ArrowLeft size={20} />} href="#/app" />
        <div className="row"><Button size="lg" className="big" label={t('repPrint')} icon={<Printer size={20} />} onClick={() => print()} /><Button size="lg" variant="primary" className="big" label={t('repSend')} icon={<ShareNetwork size={20} weight="fill" />} onClick={send} /></div></div></header>
      <main className="rep-desk">
        <Theme theme={tarajuTheme} mode="light"><article className="report" ref={paper}>
          <header className="rep-top"><Logo /><div><h1>{t('repTitle')}</h1><p>{loan.name}{loan.lender && `, ${loan.lender}`}</p></div>
            <dl><div><dt>{t('repNumber')}</dt><dd>{r.number}</dd></div><div><dt>{t('repMade')}</dt><dd><time dateTime={r.at.toISOString()}>{stamp(lang)}</time></dd></div></dl></header>

          <section className="rep-you" data-status={c.status} lang={lang}>
            <div className="rep-you-head"><h2>{t('repYou')}</h2><ListenButton text={`${say} ${t('repSayT')}. ${ask}`} /></div>
            <div className="rep-verdict"><StatusTag status={c.status} big /><p>{say}</p></div>
            <Cover plain c={c} due={loan.due} />
            <dl><div><dt>{t('loanSide')}</dt><dd>{rupees(loan.due)}</dd></div><div><dt>{t('repCover')}</dt><dd>{rupees(c.allowed)}</dd></div><div><dt>{t(c.cash ? 'bankMayAsk' : 'oRoom')}</dt><dd>{rupees(c.cash || c.allowed - loan.due)}</dd></div></dl>
            <div className="rep-say"><h3>{t('repSayT')}</h3><p>{ask}</p></div>
          </section>

          <div className="rep-bank" lang="en">
            <div className="rep-bank-head"><h2>For the bank officer</h2><p>Position as on {fmtDate(r.day, 'en')}. Figures are worked out by Taraju from what the customer entered. Please check them against the bank’s record.</p></div>
            <dl className="rep-key"><div data-status={c.status}><dt>Position</dt><dd>{status}</dd></div><div><dt>Loan to value</dt><dd>{pct(r.ltv)}</dd></div><div><dt>Permitted ceiling</dt><dd>{pct(c.limit, 0)}</dd></div><div data-status={c.status}><dt>{c.cash ? 'Shortfall' : 'Headroom'}</dt><dd>{rupees(c.cash || c.allowed - loan.due)}</dd></div></dl>

            <div className="rep-two">
              <section><h3>Loan</h3><Rows rows={[['Borrower', loan.name || 'Not given'], ['Lender', loan.lender || 'Not given'], ['Purpose', loan.business ? 'Business or farm' : 'Consumption'], ['Repayment', loan.bullet ? 'All at the end (bullet)' : 'Monthly instalments'], ['Loan date', fmtDate(loan.start, 'en') || 'Not given'], ['Due date', loan.end ? `${fmtDate(loan.end, 'en')} (${r.daysLeft! >= 0 ? `${r.daysLeft} days left` : `${-r.daysLeft!} days past`})` : 'Not given'], [loan.bullet ? 'Payable at end, with interest' : 'Outstanding', <b key="d">{rupees(loan.due)}</b>]]} /></section>
              <section><h3>Collateral</h3><Rows rows={[['Net weight', `${loan.grams} g`], ['Purity', `${loan.karat} carat`], ['Pure gold content', `${r.pure.toFixed(2)} g`], ['Previous close, 24K', `${rupees(r.prices.close)} a gram`], ['30-day average, 24K', `${rupees(r.prices.avg30)} a gram`], ...(live.current ? [['Live price when made, 24K', `${rupees(live.current)} a gram`] as [string, ReactNode]] : []), ['Price used (lower of first two)', `${rupees(c.price)} a gram`], ['Value of gold', <b key="v">{rupees(c.value)}</b>], ['Maximum loan at ceiling', <b key="m">{rupees(c.allowed)}</b>]]} /></section>
            </div>

            <section><h3>Loan limit over the past year</h3><CoverChart r={r} /><p className="fine">Limit is worked out at each day’s gold price, up to {fmtDate(m.last, 'en')}.</p></section>
            <section><h3>If the gold price falls further</h3><div className="scroll"><StressTable r={r} /></div><p className="rep-note">The loan reaches its ceiling at <b>{rupees(c.warnAt)}</b> a gram of 24K, {c.cushion >= 0 ? `${pct(c.cushion)} below` : `${pct(-c.cushion)} above`} the price used today.</p></section>

            <section><h3>Ways to bring the loan within limit</h3><Rows rows={c.cash
              ? [['Part payment now', <b key="a">{rupees(c.cash)}</b>], ['Or more gold of the same purity', `${(Math.ceil(c.goldGrams * 10) / 10).toFixed(1)} g, worth ${rupees(c.gold)}`], ['Part payment that also leaves a 10% margin', rupees(r.toMargin)]]
              : [['Needed today', 'Nothing. The loan is within its limit.'], ['Part payment for a 10% margin', r.toMargin ? rupees(r.toMargin) : 'Not needed. The margin is already 10% or more.']]} />
              {r.plan && <p className="rep-note">Repayment plan {r.plan.agreed ? 'agreed in the officer portal (demo)' : 'proposed by the customer'}: <b>{rupees(r.plan.monthly)}</b> a month for {r.plan.months} months.</p>}</section>

            <div className="rep-two">
              <section><h3>Pledged pieces</h3>{r.items.length ? <table className="rep-table"><thead><tr><th>Piece</th><th className="n">Weight</th></tr></thead><tbody>{r.items.map(i => <tr key={i.id}><td>{i.photo && <img src={i.photo} alt="" width={44} height={44} />}{i.name}</td><td className="n">{i.grams} g</td></tr>)}</tbody><tfoot><tr><td>Total</td><td className="n">{r.itemGrams} g</td></tr></tfoot></table> : <p className="fine">None recorded by the customer.</p>}{r.itemsDiffer && <p className="rep-note">The pieces add up to {r.itemGrams} g. The loan entry says {loan.grams} g. Please check the pledge record.</p>}</section>
              <section><h3>Payments recorded by the customer</h3>{r.payments.length ? <table className="rep-table"><thead><tr><th>Date</th><th>Receipt</th><th className="n">Amount</th></tr></thead><tbody>{r.payments.map(p => <tr key={p.id}><td>{fmtDate(p.date, 'en')}</td><td>{p.photo ? <img src={p.photo} alt="Receipt" width={44} height={44} /> : 'No photo'}</td><td className="n">{rupees(p.amount)}</td></tr>)}</tbody><tfoot><tr><td colSpan={2}>Total</td><td className="n">{rupees(r.paid)}</td></tr></tfoot></table> : <p className="fine">None recorded.</p>}{r.payments.length > 0 && <p className="fine">Not subtracted from the amount payable above.</p>}</section>
            </div>
            {r.notices.length > 0 && <section><h3>Warnings received</h3><table className="rep-table"><tbody>{r.notices.map(n => <tr key={n.id}><td>{new Date(n.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td><td lang={n.lang}>{n.text}</td><td>{n.seen ? 'Read' : 'Not read yet'}</td></tr>)}</tbody></table></section>}

            <section><h3>Rules applied</h3><ul className="rep-rules"><li>Ceiling used: {pct(c.limit, 0)}. {band}.</li><li>Gold is valued at the lower of the previous close and the 30-day average, on net weight and purity.</li><li>{m.source === 'own' ? 'The gold prices used were typed in by the customer. The graph shows past market prices.' : 'Gold prices are the world price in rupees plus India’s import duty (15%, and 6% before 13 May 2026), without GST. The bank’s own published rate decides.'}</li><li>Pledged gold is to be returned within 7 working days of full repayment. Delay by the lender costs it ₹5,000 a day.</li><li>The reserve price at auction is at least 90% of the gold’s value. At today’s value that is {rupees(r.floor)}.</li></ul><p className="fine">Reserve Bank of India, RBI/2025-26/47. <a href={RBI} target="_blank" rel="noreferrer">{RBI.replace('https://www.', '')}</a></p></section>

            <section className="rep-sign"><div><span />Customer’s signature</div><div><span />Bank officer’s name and signature</div><div><span />Date and branch stamp</div></section>
          </div>
          <footer className="rep-foot"><Logo /><p>{en('disclaimer')} {en('estimate')}</p><p>{r.number}<br />{stamp('en')}</p></footer>
        </article></Theme>
      </main>
    </div>
  );
}
