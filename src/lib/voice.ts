import { useEffect, useState } from 'react';
import type { Lang } from './i18n';

const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
let speaking = false;
const subs = new Set<(v: boolean) => void>();
const set = (v: boolean) => { speaking = v; subs.forEach(f => f(v)); };

function voices(): Promise<SpeechSynthesisVoice[]> {
  if (!synth) return Promise.resolve([]);
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise(r => {
    const done = () => r(synth.getVoices());
    synth.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1200);
  });
}

/** Returns false when this device cannot speak the language. */
export async function speak(text: string, lang: Lang): Promise<boolean> {
  if (!synth) return false;
  const all = await voices();
  const find = (l: string) => all.find(v => v.lang.replace('_', '-').toLowerCase().startsWith(l));
  // Marathi shares its script with Hindi, so a Hindi voice still reads it understandably.
  const v = (lang === 'en' ? find('en-in') : undefined) ?? find(lang) ?? (lang === 'mr' ? find('hi') : undefined);
  if (!v) return false;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/₹\s?([\d,]+)/g, (_, n: string) =>
    n.replace(/,/g, '') + { en: ' rupees', hi: ' रुपये', mr: ' रुपये', gu: ' રૂપિયા' }[lang]));
  u.voice = v; u.lang = v.lang; u.rate = 0.9;
  u.onend = u.onerror = () => set(false);
  set(true);
  synth.speak(u);
  return true;
}
export const hush = () => { synth?.cancel(); set(false); };
export function useSpeaking() {
  const [v, s] = useState(speaking);
  useEffect(() => { subs.add(s); return () => { subs.delete(s); }; }, []);
  return v;
}

export function hear(lang: Lang): Promise<string> {
  const W = window as unknown as Record<string, new () => any>;
  const R = W.SpeechRecognition ?? W.webkitSpeechRecognition;
  if (!R) return Promise.reject(new Error('unsupported'));
  return new Promise((ok, no) => {
    const r = new R();
    r.lang = lang + '-IN'; r.maxAlternatives = 1;
    r.onresult = (e: any) => ok(e.results[0][0].transcript as string);
    r.onerror = () => no(new Error('failed'));
    r.onend = () => no(new Error('silent'));
    r.start();
  });
}
