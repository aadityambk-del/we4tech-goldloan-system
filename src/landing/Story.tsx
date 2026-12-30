import { useEffect, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { ListenButton } from '../Chrome';
import { fmtDate, rupees, useI18n } from '../lib/i18n';
import { check, type Status } from '../lib/loan';
import { calm } from '../lib/motion';
import { StatusTag } from '../StatusTag';
import { PAY, story as S, LOAN } from './numbers';

const END = S.n - 1, clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);
/** Camera script. at: scroll position. head: last day drawn. x, y: what the camera frames. marks: warning and crossing. save: the loan with the payments. */
const FULL = { x0: -1.5, x1: END + 3, y0: 72e3, y1: 122e3 }, START = { x0: -1.5, x1: 30, y0: 88e3, y1: 121e3 }, NEAR = { x0: S.cross - 9, x1: S.cross + 8, y0: 84e3, y1: 102e3 }, REST = { x0: S.warn - 10, x1: END + 3, y0: 78e3, y1: 112e3 };
const SHOTS = [
  { at: 0, head: END, ...FULL, marks: 0, save: 0 },
  { at: 0.09, head: END, ...FULL, marks: 0, save: 0 },
  { at: 0.19, head: 14, ...START, marks: 0, save: 0 },
  { at: 0.27, head: 20, ...START, marks: 0, save: 0 },
  { at: 0.45, head: S.cross - 3, x0: S.cross - 38, x1: S.cross + 4, y0: 84e3, y1: 112e3, marks: 0, save: 0 },
  { at: 0.55, head: S.cross + 3, ...NEAR, marks: 0, save: 0 },
  { at: 0.61, head: END, ...NEAR, marks: 0, save: 0 },
  { at: 0.71, head: END, ...REST, marks: 1, save: 0 },
  { at: 0.79, head: END, ...REST, marks: 1, save: 0 },
  { at: 0.9, head: END, ...REST, marks: 1, save: 1 },
  { at: 1, head: END, ...REST, marks: 1, save: 1 },
];
type Shot = (typeof SHOTS)[number];
function shotAt(p: number): Shot {
  const i = Math.max(1, SHOTS.findIndex(s => s.at >= p)), a = SHOTS[i - 1], b = SHOTS[i], k = ease(clamp((p - a.at) / (b.at - a.at)));
  return Object.fromEntries(Object.keys(a).map(f => [f, mix(a[f as keyof Shot], b[f as keyof Shot], k)])) as Shot;
}
/** When each block of words is on screen: fades in over the first pair, out over the second. */
const WORDS = [[-2, -1, 0.05, 0.09], [0.1, 0.14, 0.26, 0.29], [0.32, 0.36, 0.44, 0.47], [0.51, 0.55, 0.62, 0.65], [0.68, 0.72, 0.79, 0.82], [0.85, 0.89, 2, 3]];
const at = (arr: number[], i: number) => { const a = Math.floor(clamp(i, 0, END)), b = Math.min(END, a + 1); return mix(arr[a], arr[b], clamp(i, 0, END) - a); };

export function Story() {
  const { t, lang, mode } = useI18n(), still = calm();
  const root = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), words = useRef<(HTMLDivElement | null)[]>([]), limitEl = useRef<HTMLSpanElement>(null), loanEl = useRef<HTMLSpanElement>(null);
  const [status, setStatus] = useState<Status>('act'), introduced = useRef(false);

  useEffect(() => {
    const el = root.current!, canvas = cv.current!, g = canvas.getContext('2d')!, style = getComputedStyle(document.documentElement), c = (n: string) => style.getPropertyValue('--' + n).trim();
    const col = { gold: c('gold'), ink: c('ink'), soft: c('ink-soft'), line: c('line'), up: c('up'), down: c('down'), sheet: c('sheet'), act: c('act'), safe: c('safe'), on: c('on-action') }, font = c('font');
    const months = S.time.flatMap((d, i) => (i && d.slice(0, 7) !== S.time[i - 1].slice(0, 7) ? [{ i, name: new Date(d + 'T00:00:00').toLocaleDateString(lang + '-IN', { month: 'short' }) }] : []));
    let W = 0, H = 0, wide = true, p = -1, goal = 0, id = 0, seen = true, last = 0, t0 = 0, was: Status | '' = '', pointer: number | null = null;
    const intro = () => (still || introduced.current ? 1 : t0 ? 1 - (1 - clamp((performance.now() - t0) / 1500)) ** 4 : 0);

    const tag = (text: string, x: number, y: number, bg: string, fg: string, align: 'left' | 'center' | 'right' = 'left') => {
      g.font = `600 13px ${font}`; const w = g.measureText(text).width + 18, l = clamp(align === 'left' ? x : align === 'right' ? x - w : x - w / 2, wide ? W * 0.44 : 8, W - w - 8);
      g.fillStyle = bg; g.beginPath(); g.roundRect(l, y - 13, w, 26, 6); g.fill(); g.fillStyle = fg; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, l + 9, y + 1);
    };
    const draw = () => {
      if (!limitEl.current || !loanEl.current) return;
      const s = shotAt(p), k = intro(), head = k < 1 ? Math.max(1, s.head * k) : s.head;
      const L = wide ? W * 0.46 : 12, R = W - (wide ? 112 : 72), T = wide ? 196 : H * 0.5, B = H - (wide ? 64 : 44);
      const X = (i: number) => L + ((i - s.x0) / (s.x1 - s.x0)) * (R - L), Y = (v: number) => B - ((v - s.y0) / (s.y1 - s.y0)) * (B - T);
      const loan = (i: number) => mix(LOAN.due, at(S.saved, Math.round(i)), s.save);
      g.clearRect(0, 0, W, H); g.lineJoin = 'round';
      // grid
      g.font = `400 12px ${font}`; g.textBaseline = 'middle'; g.textAlign = 'left';
      // finer lines fade in as the camera closes in, so nothing pops
      const fade = (x: number, a: number, b: number) => clamp((x - a) / (b - a)), perK = ((B - T) / (s.y1 - s.y0)) * 1e3;
      for (let v = Math.ceil(s.y0 / 1e3) * 1e3; v <= s.y1; v += 1e3) { const a = Math.max(v % 10e3 ? 0 : 1, v % 5e3 ? 0 : fade(perK * 5, 46, 70), v % 2e3 ? 0 : fade(perK * 2, 46, 66)) * Math.min(fade(v, s.y0, s.y0 + 14 / perK * 1e3), fade(-v, -s.y1, -s.y1 + 14 / perK * 1e3)); if (!a) continue; g.globalAlpha = a; g.strokeStyle = col.line; g.lineWidth = 1; g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(R, Y(v)); g.stroke(); g.fillStyle = col.soft; g.fillText(rupees(v), R + 8, Y(v)); }
      g.textAlign = 'center'; const month = X(21.8) - X(0);
      months.forEach((m, n) => { const x = X(m.i), a = Math.max(n % 2 ? fade(month, 38, 54) : 1, 0) * Math.min(fade(x, L, L + 26), fade(-x, -R, -R + 26)); if (!a) return; g.globalAlpha = a; g.fillStyle = col.soft; g.fillText(m.name, x, B + 20); });
      g.globalAlpha = 1;
      g.save(); g.beginPath(); g.rect(L - 1, T - 30, R - L + 2, B - T + 30); g.clip();
      // room above the loan is green, shortfall below it is red
      const from = Math.max(0, Math.floor(s.x0)), to = Math.min(head, Math.ceil(s.x1)); let i = 0;
      const pts: number[] = []; for (let j = from; j < to; j++) pts.push(j); pts.push(to);
      // split exactly where the two lines meet, so the colours change at the crossing
      const gapAt = (q: number) => at(S.cover, q) - loan(q);
      for (let j = pts.length - 1; j > 0; j--) { const a = gapAt(pts[j - 1]), b = gapAt(pts[j]); if (a * b < 0) pts.splice(j, 0, pts[j - 1] + (pts[j] - pts[j - 1]) * (a / (a - b))); }
      const over = (j: number) => gapAt((pts[j] + pts[j + 1]) / 2) >= 0;
      while (i < pts.length - 1) {
        const good = over(i); let j = i; while (j < pts.length - 1 && over(j) === good) j++;
        g.beginPath(); for (let q = i; q <= j; q++) g.lineTo(X(pts[q]), Y(at(S.cover, pts[q]))); for (let q = j; q >= i; q--) g.lineTo(X(pts[q]), Y(loan(pts[q])));
        g.globalAlpha = good ? 0.1 : 0.42; g.fillStyle = good ? col.up : col.down; g.fill(); g.globalAlpha = 1; i = Math.max(j, i + 1);
      }
      // the loan
      g.strokeStyle = col.ink; g.lineWidth = 2; g.beginPath(); for (let q = from; q <= Math.min(END, Math.ceil(s.x1)); q++) { if (q > from) g.lineTo(X(q), Y(loan(q - 1))); g.lineTo(X(q), Y(loan(q))); } g.stroke();
      // what the gold covers; the days still to come stay faint
      if (k === 1 && head < END) { g.globalAlpha = 0.24; g.strokeStyle = col.gold; g.lineWidth = 2; g.beginPath(); g.moveTo(X(head), Y(at(S.cover, head))); for (let q = Math.floor(head) + 1; q <= Math.min(END, Math.ceil(s.x1)); q++) g.lineTo(X(q), Y(S.cover[q])); g.stroke(); g.globalAlpha = 1; }
      g.strokeStyle = col.gold; g.lineWidth = wide ? 3 : 2.5; g.beginPath(); for (const q of pts) g.lineTo(X(q), Y(at(S.cover, q))); g.stroke();
      if (s.save > 0) S.pays.forEach((d, n) => { const a = clamp(s.save * 3 - n); if (!a) return; g.globalAlpha = a; g.fillStyle = col.up; g.beginPath(); g.arc(X(d), Y(loan(d)), 6, 0, 7); g.fill(); g.globalAlpha = 1; });
      g.restore();
      // the warning, the crossing, and the time between them
      if (s.marks > 0.01) {
        const a = X(S.warn), b = X(S.cross), top = T + 8, reach = mix(b, a, s.marks); g.globalAlpha = clamp(s.marks * 2);
        g.lineWidth = 1.5; g.setLineDash([5, 5]); g.strokeStyle = col.act; g.globalAlpha *= 1 - s.save * 0.65; g.beginPath(); g.moveTo(b, top); g.lineTo(b, B); g.stroke(); g.setLineDash([]);
        g.globalAlpha = clamp(s.marks * 2) * (1 - s.save); g.strokeStyle = col.soft; g.beginPath(); g.moveTo(b, top + 28); g.lineTo(reach, top + 28); g.stroke();
        if (s.save < 0.5) tag(t('lCrossMark'), b, top, col.down, col.sheet, 'center');
        g.globalAlpha = clamp(s.marks * 3 - 2); g.strokeStyle = col.gold; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(a, top); g.lineTo(a, B); g.stroke(); g.setLineDash([]);
        if (s.save < 1) { g.globalAlpha *= 1 - s.save; tag(t('lDays', { n: Math.round(S.early * s.marks) }), (a + b) / 2, top + 28, col.sheet, col.ink, 'center'); }
        g.globalAlpha = clamp(s.marks * 3 - 2); tag(t('lWarnMark'), a, top, col.gold, col.on, 'center'); g.globalAlpha = 1;
      }
      const h = pointer !== null ? clamp(s.x0 + ((pointer - L) / (R - L)) * (s.x1 - s.x0), 0, head) : Math.min(head, s.x1), hx = X(h), hv = at(S.cover, h);
      if (pointer !== null) { g.strokeStyle = col.soft; g.lineWidth = 1; g.beginPath(); g.moveTo(hx, T); g.lineTo(hx, B); g.stroke(); }
      g.fillStyle = col.gold; g.globalAlpha = 0.22; g.beginPath(); g.arc(hx, Y(hv), 13, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(hx, Y(hv), 5.5, 0, 7); g.fill();
      if (pointer !== null) tag(fmtDate(S.time[Math.round(h)], lang), hx, B - 14, col.sheet, col.ink, 'center');
      const ln = loan(h); limitEl.current!.textContent = rupees(hv); loanEl.current!.textContent = rupees(ln);
      const st = check({ ...LOAN, due: ln }, hv / 7.0125).status; if (st !== was) { was = st; setStatus(st); }
    };
    const speak = () => WORDS.forEach(([a, b, x, y], n) => {
      const w = words.current[n]; if (!w) return;
      if (still) { w.style.cssText = ''; return; }
      const o = Math.min(clamp((p - a) / (b - a)), clamp((y - p) / (y - x))), dir = p < b ? 1 : -1;
      w.style.opacity = String(o); w.style.transform = `translateY(${((1 - o) * 20 * dir).toFixed(1)}px)`; w.style.visibility = o < 0.02 ? 'hidden' : 'visible';
    });
    const frame = (now: number) => {
      id = 0; const dt = Math.min(50, now - last || 16); last = now;
      p = Math.abs(goal - p) < 0.0004 ? goal : p + (goal - p) * (1 - Math.exp(-dt / 45)); // eases wheel steps, the same at any frame rate
      draw(); speak();
      if (intro() >= 1 && t0) introduced.current = true;
      if (seen && (p !== goal || intro() < 1)) id = requestAnimationFrame(frame); else last = 0;
    };
    const wake = () => { if (!id && seen) id = requestAnimationFrame(frame); };
    const scroll = () => { const r = el.getBoundingClientRect(); goal = still ? 1 : clamp(-r.top / (r.height - innerHeight)); if (p < 0) p = goal; wake(); };
    const size = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); W = r.width; H = r.height; wide = W > 940; canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); scroll(); if (p >= 0) draw(); };
    const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const x = e.clientX - canvas.getBoundingClientRect().left; pointer = x > W * (wide ? 0.46 : 0) && x < W - 112 ? x : null; wake(); }, leave = () => { pointer = null; wake(); };
    const ro = new ResizeObserver(size), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); });
    t0 = performance.now(); size(); ro.observe(canvas); io.observe(el); addEventListener('scroll', scroll, { passive: true }); el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
    document.fonts.ready.then(() => p >= 0 && W && draw());
    return () => { cancelAnimationFrame(id); ro.disconnect(); io.disconnect(); removeEventListener('scroll', scroll); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, [lang, mode, still, t]);

  const block = (n: number) => (e: HTMLDivElement | null) => { words.current[n] = e; };
  const beats = [[t('lBorrow', { amt: rupees(LOAN.due) }), t('lBorrowX')], [t('lFall'), t('lFallX')], [t('lCross', { date: fmtDate(S.time[S.cross], lang) }), t('lCrossX', { amt: rupees(S.ask) })], [t('lWarn', { n: S.early }), t('lWarnX')], [t('lSave'), t('lSaveX', { amt: rupees(PAY) })]];
  return (
    <section className="story" ref={root} data-still={still}>
      <div className="story-stage">
        <canvas ref={cv} className="story-canvas" role="img" aria-label={beats.map(b => b.join(' ')).join(' ')} />
        <dl className="story-hud"><div><dt><i className="key-gold" />{t('loanLimit')}</dt><dd><span ref={limitEl} /></dd></div><div><dt><i />{t('oLoan')}</dt><dd><span ref={loanEl} /></dd></div><div><StatusTag status={status} /></div></dl>
        <div className="wrap story-words">
          <div ref={block(0)} className="story-hero"><h1>{t('heroTitle')}</h1><p>{t('heroText')}</p><div className="row"><Button size="lg" variant="primary" className="big" label={t('checkLoan')} href="#/app" /><Button size="lg" className="big" label={t('toMarket')} href="#/market" /><ListenButton text={`${t('heroTitle')}. ${t('heroText')}`} /></div><p className="fine">{t('lStorySample')}</p></div>
          {beats.map(([h, x], n) => <div key={n} ref={block(n + 1)}><h2>{h}</h2><p>{x}</p></div>)}
        </div>
      </div>
    </section>
  );
}
