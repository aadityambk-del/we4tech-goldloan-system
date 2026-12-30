import { useState, type ComponentType } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { EnvelopeOpen, HandCoins, Handbag, Microphone, Plus, SignIn, Storefront, User, Wallet } from '@phosphor-icons/react';
import { Selector } from '@astryxdesign/core/Selector';
import { Shell, type NavGroup } from '../Shell';
import { useSay } from '../Chrome';
import { rupees, useI18n, type Key } from '../lib/i18n';
import { check, priceUsed } from '../lib/loan';
import { update, useLoan, useSession, useStore } from '../lib/store';
import { hear } from '../lib/voice';
import { Dialog } from '@astryxdesign/core/Dialog';
import { StatusTag } from '../StatusTag';
import { Gate } from '../account/Account';
import { Gold } from './Gold';
import { Before } from './Before';
import { Pay } from './Pay';
import { NoticePage } from './Notice';
import { Return } from './Return';

/** A page that reads the person's own loan. It starts afresh for another loan or another person. */
const own = (Page: ComponentType, title?: Key, text?: Key) => function Own() {
  const { user } = useSession(), loan = useLoan();
  return user?.role === 'user' && loan ? <Page key={Page === Gold ? user.id : loan.id} /> : <Gate title={title} text={text} />;
};
/** The two calculators here work without an account. */
function Back() { const loan = useLoan(); return <Return key={loan?.id} />; }
const PAGES: NavGroup['items'] = [
  { tab: 'app', label: 'navGold', icon: Wallet, Page: own(Gold) }, { tab: 'app/pay', label: 'navPay', icon: HandCoins, Page: own(Pay, 'planTitle') }, { tab: 'app/return', label: 'navReturn', icon: Handbag, Page: Back },
  { tab: 'app/new', label: 'navBefore', icon: Storefront, Page: Before }, { tab: 'app/letter', label: 'navNotice', icon: EnvelopeOpen, Page: own(NoticePage, 'letterTitle', 'letterText') },
];

/** Matches a spoken question by the words people use for paying, prices and safety. */
export function intent(said: string): 'pay' | 'when' | 'safe' | null {
  const s = said.toLowerCase();
  if (/pay|money|how much|भर|देना|कितने पैसे|किती|पैसे|ભર|કેટલા|પૈસા/.test(s)) return 'pay';
  if (/price|rate|when|trouble|भाव|कब|कधी|परेशानी|अडचण|ભાવ|ક્યારે|મુશ્કેલી/.test(s)) return 'when';
  if (/safe|gold|सुरक्षित|सोना|सोने|સલામત|સોનું/.test(s)) return 'safe';
  return null;
}

function Ask({ open, close }: { open: boolean; close: () => void }) {
  const { t, lang } = useI18n(), say = useSay(), loan = useLoan(), s = useStore();
  const [state, setState] = useState<'idle' | 'on' | 'noMic' | 'notHeard'>('idle'), [answer, setAnswer] = useState('');
  const c = check(loan, priceUsed(s.price));
  const reply = (k: 'pay' | 'when' | 'safe') => {
    const sums = c.status === 'act' ? t('actSay', { amt: rupees(c.cash) }) : t(c.status === 'safe' ? 'safeSay' : 'carefulSay');
    const a = k === 'when' ? t('warnAt', { amt: rupees(c.warnAt) }) : k === 'pay' && c.status !== 'act' ? t('nothingNow') + '. ' + sums : sums;
    setAnswer(a); say(a);
  };
  const listen = async () => {
    setState('on'); setAnswer('');
    try { const k = intent(await hear(lang)); setState(k ? 'idle' : 'notHeard'); if (k) reply(k); } catch (e) { setState((e as Error).message === 'silent' ? 'notHeard' : 'noMic'); }
  };
  return (
    <Dialog isOpen={open} onOpenChange={o => { if (!o) { setState('idle'); setAnswer(''); close(); } }} width={520} padding={6}>
      <div className="ask">
        <h2>{t('askTitle')}</h2>
        <button className={'mic' + (state === 'on' ? ' is-on' : '')} onClick={listen} disabled={state === 'on'}><Microphone weight="fill" aria-hidden="true" /><span>{t(state === 'on' ? 'hearing' : 'speakNow')}</span></button>
        {(state === 'noMic' || state === 'notHeard') && <p role="status" className="note">{t(state)}</p>}
        {answer && <div className="answer" role="status"><StatusTag status={c.status} /><p>{answer}</p></div>}
        <div className="ask-list">{([['safe', 'isSafe'], ['pay', 'askPay'], ['when', 'askWhen']] as const).map(([k, l]) => <Button key={k} className="big" size="lg" label={t(l)} onClick={() => reply(k)} />)}</div>
        <Button size="lg" variant="ghost" label={t('close')} onClick={close} />
      </div>
    </Dialog>
  );
}

function AccountBar({ onAsk }: { onAsk: () => void }) {
  const { t } = useI18n(), s = useStore(), loan = useLoan(), { ready, user } = useSession();
  if (!ready || (user && user.role !== 'user')) return null;
  if (!user) return <Button className="big" size="lg" label={t('signIn')} icon={<SignIn size={20} />} href="#/signin" />;
  if (!loan) return <Button className="big" size="lg" label={t('addPerson')} icon={<Plus size={20} />} href="#/app/add" />;
  return <>
    <Selector size="lg" width={200} label={t('loanSide')} isLabelHidden value={loan.id} options={s.loans.map(l => ({ value: l.id, label: l.name }))} startIcon={<User size={18} />} onChange={v => v && update(() => ({ active: v }))} />
    <Button className="ask-btn" size="lg" label={t('ask')} icon={<Microphone size={20} weight="fill" />} onClick={onAsk} />
  </>;
}

export default function Borrower() {
  const [ask, setAsk] = useState(false), loan = useLoan();
  return <>
    <Shell label="borrower" swap={{ to: '#/office', label: 'office' }} tools={<AccountBar onAsk={() => setAsk(true)} />} groups={[{ items: PAGES }]} />
    {loan && <Ask open={ask} close={() => setAsk(false)} />}
  </>;
}
