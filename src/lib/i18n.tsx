import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import D, { type Key } from './dict';

export const LANGS = ['en', 'hi', 'mr', 'gu'] as const;
export type Lang = (typeof LANGS)[number];
export type Mode = 'light' | 'dark';
export const LANG_NAME: Record<Lang, string> = { en: 'English', hi: 'हिंदी', mr: 'मराठी', gu: 'ગુજરાતી' };
export type Vars = Record<string, string | number>;
export type { Key };

export const tr = (lang: Lang, key: Key, vars?: Vars) => {
  let s: string = D[key][LANGS.indexOf(lang)];
  if (vars) for (const k in vars) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
};
export const rupees = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
export const fmtDate = (iso: string, lang: Lang) =>
  iso ? new Date(iso + 'T00:00:00').toLocaleDateString(lang + '-IN-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

interface Ctx {
  lang: Lang; setLang(l: Lang): void; mode: Mode; setMode(m: Mode): void;
  t(key: Key, vars?: Vars): string;
}
const C = createContext<Ctx>(null!);
export const useI18n = () => useContext(C);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem('taraju.lang') as Lang | null;
    const nav = navigator.language.slice(0, 2) as Lang;
    return saved && LANGS.includes(saved) ? saved : LANGS.includes(nav) ? nav : 'en';
  });
  const [mode, setMode] = useState<Mode>(() =>
    (localStorage.getItem('taraju.look') as Mode | null) ?? 'light');
  useEffect(() => { localStorage.setItem('taraju.lang', lang); document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { localStorage.setItem('taraju.look', mode); document.documentElement.dataset.mode = mode; }, [mode]);
  const value = useMemo<Ctx>(() => ({ lang, setLang, mode, setMode, t: (k, v) => tr(lang, k, v) }), [lang, mode]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
