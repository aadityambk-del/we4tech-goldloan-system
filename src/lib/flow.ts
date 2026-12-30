import Lenis from 'lenis';
import { useEffect, useSyncExternalStore, type RefObject } from 'react';
import { calm, transition } from './motion';
import { hush } from './voice';

/** The borrower's tabs, in the order the page scrolls through them. The address after # is the tab. */
export const TABS = ['', 'market', 'app', 'app/pay', 'app/return', 'app/new', 'app/letter'];
/** Banks and government have a page of their own, one tab at a time. */
export const OFFICE = ['office', 'office/plans', 'office/notices', 'office/districts', 'office/complaints'];
const path = (hash: string) => hash.replace(/^#\/?/, '');
export const tabOf = (hash: string) => { const t = path(hash); return TABS.includes(t) || OFFICE.includes(t) ? t : t.startsWith('office') ? 'office' : ''; };
/** Which screen an address belongs to. */
export const viewOf = (hash: string) => (path(hash) === 'app/add' ? 'add' : path(hash) === 'app/report' ? 'report' : /^sign(in|up)$/.test(path(hash)) ? 'sign' : path(hash).startsWith('office') ? 'office' : 'flow');

let active = tabOf(location.hash);
const heard = new Set<() => void>(), moved = new Set<(tab: string, progress: number) => void>();
export const setActive = (t: string) => { if (t !== active) { active = t; heard.forEach(f => f()); } };
export const useActive = () => useSyncExternalStore(f => { heard.add(f); return () => { heard.delete(f); }; }, () => active);
/** Called on each scrolled frame with the tab in view and how far through it the reader is. Write to refs, not to state. */
export const onProgress = (f: (tab: string, progress: number) => void) => { moved.add(f); return () => { moved.delete(f); }; };

/** Turns scrolling into tab changes, and tab clicks into scrolling. */
export function useFlow(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current!; let id = 0, waiting: string | null = tabOf(location.hash), held: HTMLElement | null = null, off = 0;
    // Wheel steps glide. Touch keeps the phone's own scrolling, and calm mode has none of it.
    const glide = calm() ? null : new Lenis({ lerp: 0.13, autoRaf: true, allowNestedScroll: true, prevent: n => n.matches('dialog, [popover], [role="listbox"]') });
    const to = (y: number, now: boolean) => { glide?.resize(); if (glide) glide.scrollTo(y, now ? { immediate: true, force: true } : { duration: 0.9, easing: t => 1 - (1 - t) ** 4 }); else scrollTo({ top: y, behavior: 'instant' }); };
    const find = (t: string) => el.querySelector<HTMLElement>(`[data-tab="${t}"]`), topOf = (s: HTMLElement) => s.getBoundingClientRect().top + scrollY;
    const hold = (s: HTMLElement) => { held = s; off = topOf(s); };
    // If anything above the reader changes height, keep their place.
    const keep = () => { if (!held?.isConnected) return; const d = topOf(held) - off; if (Math.abs(d) > 1) { to(scrollY + d, true); off += d; } };
    const read = () => {
      id = 0; if (waiting !== null || viewOf(location.hash) !== 'flow') return;
      keep();
      const line = innerHeight * 0.4, all = [...el.querySelectorAll<HTMLElement>('[data-tab]')];
      let s = all[0]; for (const x of all) if (x.getBoundingClientRect().top <= line) s = x;
      const r = s.getBoundingClientRect(), tab = s.dataset.tab!; hold(s);
      if (tab !== active) { setActive(tab); history.replaceState(null, '', '#/' + tab); }
      moved.forEach(f => f(tab, Math.min(1, Math.max(0, (line - r.top) / r.height))));
    };
    const soon = () => { id ||= requestAnimationFrame(read); };
    const go = (tab: string, first = false) => {
      const s = find(tab); if (!s) { waiting = tab; return; }
      waiting = null; el.style.visibility = '';
      const y = tab ? topOf(s) - parseFloat(getComputedStyle(s).scrollMarginTop) : 0, near = Math.abs(y - scrollY) < innerHeight * 2.5;
      if (first || !near) { const jump = () => { to(y, true); hold(s); setActive(tab); }; if (first) jump(); else transition(jump); } else to(y, false);
      if (!first) s.focus({ preventScroll: true });
      soon();
    };
    const hash = () => { if (viewOf(location.hash) !== 'flow') return; hush(); go(tabOf(location.hash)); };
    const ro = new ResizeObserver(() => {
      if (waiting !== null) { go(waiting, true); return; }
      keep(); soon();
    });
    history.scrollRestoration = 'manual'; if (waiting) el.style.visibility = 'hidden';
    go(waiting, true); ro.observe(el); addEventListener('scroll', soon, { passive: true }); addEventListener('hashchange', hash);
    return () => { glide?.destroy(); cancelAnimationFrame(id); ro.disconnect(); removeEventListener('scroll', soon); removeEventListener('hashchange', hash); };
  }, [root]);
}
