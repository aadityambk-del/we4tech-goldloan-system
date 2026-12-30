import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Cross-fades between two states of the page, and slides anything that shares a view-transition-name. */
export function transition(change: () => void, kind = 'page') {
  const d = document as Document & { startViewTransition?: (f: () => void) => { ready: Promise<void>; finished: Promise<void> } };
  if (!d.startViewTransition || calm() || document.hidden) { change(); return; }
  document.documentElement.dataset.move = kind;
  const move = d.startViewTransition(() => flushSync(change));
  move.ready.catch(() => {}); // a newer move replaced this one, which is fine
  move.finished.finally(() => { delete document.documentElement.dataset.move; });
}
/** Follows a number smoothly. Always lands exactly on it. */
export function useGlide(to: number, ms = 420) {
  const [v, set] = useState(to), now = useRef(to);
  useEffect(() => {
    if (calm() || document.hidden) { now.current = to; set(to); return; }
    const from = now.current, t0 = performance.now(); let id = 0;
    const tick = (t: number) => { const p = Math.min(1, Math.max(0, (t - t0) / ms)); now.current = p === 1 ? to : from + (to - from) * (1 - (1 - p) ** 4); set(now.current); if (p < 1) id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [to, ms]);
  return v;
}
/** Rows glide to their new place when their order changes. Mark each with data-flip. */
export function useFlip<T extends HTMLElement>(order: string) {
  const ref = useRef<T>(null), was = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    ref.current?.querySelectorAll<HTMLElement>('[data-flip]').forEach(el => {
      const row = el.closest('tr') ?? el, k = el.dataset.flip!, y = row.offsetTop, old = was.current.get(k); next.set(k, y);
      if (old !== undefined && old !== y && !calm()) row.animate([{ transform: `translateY(${old - y}px)` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.9,.25,1)' });
    });
    was.current = next;
  }, [order]);
  return ref;
}
