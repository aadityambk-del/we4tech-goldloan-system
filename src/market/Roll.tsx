import { rupees } from '../lib/i18n';
/** A price whose digits roll like a meter. Screen readers get the plain number. */
export function Roll({ n }: { n: number }) {
  const s = rupees(n);
  return (
    <span className="roll"><span className="sr">{s}</span><span aria-hidden="true">
      {[...s].map((c, i) => /\d/.test(c) ? <span className="reel" key={s.length - i}><span style={{ transform: `translateY(${-c}em)` }}>{'0123456789'.split('').map(d => <i key={d}>{d}</i>)}</span></span> : <span key={s.length - i}>{c}</span>)}
    </span></span>
  );
}
