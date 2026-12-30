import { memo, useEffect, useRef, type ComponentType, type ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { useActive } from './lib/flow';
import { useI18n, type Key } from './lib/i18n';
import { calm } from './lib/motion';

export interface NavGroup { title?: Key; items: { tab: string; label: Key; icon: Icon; Page: ComponentType; count?: number }[] }
/** Pages take no props, so a tab change never redraws them. */
const Sheet = memo(({ Page }: { Page: ComponentType }) => <Page />);
/** A portal with a sidebar on a computer and a bottom bar on a phone. Its pages are stacked in scroll order, or shown one at a time when `single`. */
export function Shell({ groups, label, tools, swap, single }: { groups: NavGroup[]; label: Key; single?: boolean; tools?: ReactNode; swap: { to: string; label: Key } }) {
  const { t, lang } = useI18n(), active = useActive(), nav = useRef<HTMLElement>(null), mark = useRef<HTMLElement>(null), placed = useRef(false);
  const items = groups.flatMap(g => g.items), here = items.some(i => i.tab === active);
  // One highlight slides between the items.
  useEffect(() => {
    const place = () => {
      if (!nav.current || !mark.current) return;
      const a = nav.current?.querySelector<HTMLElement>('[aria-current]'), m = mark.current!;
      m.hidden = !a; if (!a) { placed.current = false; return; }
      const n = nav.current!.getBoundingClientRect(), r = a.getBoundingClientRect();
      m.style.transition = placed.current && !calm() ? '' : 'none';
      m.style.transform = `translate(${r.left - n.left - nav.current!.clientLeft}px, ${r.top - n.top - nav.current!.clientTop}px)`; m.style.setProperty('--w', r.width + 'px'); m.style.setProperty('--h', r.height + 'px'); placed.current = true;
    };
    place(); const o = new ResizeObserver(place); o.observe(nav.current!); return () => o.disconnect();
  }, [active, lang]);
  return (
    <div className="shell">
      <aside className="side" data-here={here}>
        <nav ref={nav} aria-label={t(label)}><i className="side-mark" ref={mark} aria-hidden="true" />
          {groups.map((g, i) => <div key={i}>{g.title && <h2>{t(g.title)}</h2>}{g.items.map(({ tab, label: l, icon: I, count }) => <a key={tab} href={'#/' + tab} aria-current={tab === active ? 'page' : undefined}><I size={22} weight={tab === active ? 'fill' : 'regular'} aria-hidden="true" /><span>{t(l)}</span>{!!count && <b>{count}</b>}</a>)}</div>)}
        </nav>
        <a className="side-swap" href={swap.to}>{t(swap.label)}</a>
      </aside>
      <div className="shell-main">
        <div className="bar"><div className="bar-tools">{tools}</div></div>
        {(single ? items.filter(i => i.tab === active) : items).map(({ tab, label: l, Page }) => <section key={tab} data-tab={tab} tabIndex={-1} aria-label={t(l)} className="body"><Sheet Page={Page} /></section>)}
      </div>
    </div>
  );
}
