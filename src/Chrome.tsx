import { Selector } from '@astryxdesign/core/Selector';
import { Button } from '@astryxdesign/core/Button';
import { Moon, SpeakerHigh, Stop, Sun, Translate } from '@phosphor-icons/react';
import { useToast } from '@astryxdesign/core/Toast';
import { LANGS, LANG_NAME, useI18n, type Lang } from './lib/i18n';
import { transition } from './lib/motion';
import { getSession, update } from './lib/store';
import { hush, speak, useSpeaking } from './lib/voice';

export function Logo({ href = '#/' }: { href?: string }) {
  const { t } = useI18n();
  return (
    <a className="logo" href={href}>
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect width="32" height="32" rx="7" /><path d="M7 20.5l5.2-6 4.3 3.6L25 9M7 25h18" /></svg>
      <span>{t('brand')}</span>
    </a>
  );
}
export function LangPicker() {
  const { lang, setLang, t } = useI18n();
  return (
    <Selector label={t('language')} isLabelHidden startIcon={<Translate size={20} />} value={lang} width={150} size="lg"
      options={LANGS.map(l => ({ value: l, label: LANG_NAME[l] }))} onChange={v => { if (!v) return; setLang(v as Lang); if (getSession().user?.role === 'user') update(() => ({ lang: v as Lang })); }} />
  );
}
export function ModeButton() {
  const { mode, setMode, t } = useI18n();
  const to = mode === 'dark' ? 'light' : 'dark';
  return <Button label={t(to)} isIconOnly size="lg" variant="ghost" icon={mode === 'dark' ? <Sun size={24} /> : <Moon size={24} />} onClick={e => { const r = document.documentElement.style; r.setProperty('--x', e.clientX + 'px'); r.setProperty('--y', e.clientY + 'px'); transition(() => { document.documentElement.dataset.mode = to; setMode(to); }, 'theme'); }} />;
}
export function useSay() {
  const { lang, t } = useI18n(), toast = useToast();
  return async (text: string, l: Lang = lang) => { if (!(await speak(text, l))) toast({ body: t('noVoice') }); };
}
export function ListenButton({ text, className = '' }: { text: string; className?: string }) {
  const { t } = useI18n(), say = useSay(), on = useSpeaking();
  return (
    <Button className={'big listen ' + className} size="lg" label={t(on ? 'stop' : 'listen')} icon={on ? <Stop size={24} weight="fill" /> : <SpeakerHigh size={24} weight="fill" />}
      onClick={() => (on ? hush() : say(text))} />
  );
}
