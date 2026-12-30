import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog } from '@astryxdesign/core/Dialog';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Plus, SignIn as In, SignOut, Trash, UserCircle, UserPlus } from '@phosphor-icons/react';
import { ListenButton } from '../Chrome';
import { useI18n, type Key } from '../lib/i18n';
import { goLive } from '../lib/prices';
import { deleteAccount, signOut, useSession } from '../lib/store';

/** Ends the session and forgets a gold price this person typed on this device. */
export function useSignOut() {
  const [state, set] = useState<'' | 'busy' | 'failed'>('');
  return { state, out: async () => { set('busy'); const e = await signOut(); set(e ? 'failed' : ''); if (!e) { goLive(); location.hash = '#/'; } } };
}
const phone = matchMedia('(max-width: 640px)'), watch = (f: () => void) => { phone.addEventListener('change', f); return () => phone.removeEventListener('change', f); };
/** In every top bar: Sign in for a visitor, the person's own name once they are in. */
export function AccountButton() {
  const { t } = useI18n(), { ready, user } = useSession(), [open, setOpen] = useState(false), [del, setDel] = useState(false), [pin, setPin] = useState(''), [err, setErr] = useState<Key | ''>('');
  const { state, out } = useSignOut(), small = useSyncExternalStore(watch, () => phone.matches);
  const close = () => { setOpen(false); setDel(false); setPin(''); setErr(''); };
  const remove = async () => {
    const e = await deleteAccount(pin);
    if (e) setErr(({ pin: 'ePin', wrong: 'eWrong', locked: 'eLocked' } as Record<string, Key>)[e] ?? 'eOffline'); else { close(); goLive(); location.hash = '#/'; }
  };
  if (!user) return <Button className="acct" size="lg" isIconOnly={small} style={{ visibility: ready ? undefined : 'hidden' }} label={t('signIn')} icon={<In size={20} />} href="#/signin" />;
  return <>
    <Button className="acct" size="lg" isIconOnly={small} label={small ? `${t('account')}: ${user.name}` : user.name.split(' ')[0]} aria-label={`${t('account')}: ${user.name}`} icon={<UserCircle size={22} weight="fill" />} onClick={() => setOpen(true)} />
    <Dialog isOpen={open} onOpenChange={o => !o && close()} width={440} padding={6}>
      <div className="ask acct-box">
        <h2>{user.name}</h2><p>{user.phone}{user.org && <><br />{user.org}</>}</p>
        {del ? <><p className="note note-bad">{t('delX')}</p>
          <TextInput size="lg" type="password" inputMode="numeric" autoComplete="current-password" label={t('pin')} value={pin} onChange={v => { setErr(''); setPin(v.replace(/\D/g, '').slice(0, 6)); }} status={err ? { type: 'error', message: t(err) } : undefined} />
          <Button className="big" size="lg" variant="destructive" label={t('delAcc')} icon={<Trash size={20} />} onClick={remove} /><Button size="lg" variant="ghost" label={t('back')} onClick={() => { setDel(false); setErr(''); }} /></>
          : <><Button className="big" size="lg" variant="primary" label={t('signOut')} icon={<SignOut size={20} weight="bold" />} isLoading={state === 'busy'} onClick={async () => { await out(); setOpen(false); }} />{state === 'failed' && <p className="error" role="alert">{t('eOffline')}</p>}
            <Button size="lg" label={t('close')} onClick={close} /><Button size="lg" variant="ghost" label={t('delAcc')} onClick={() => setDel(true)} /></>}
      </div>
    </Dialog>
  </>;
}
/** Says so when a change has not reached the account. */
export function SaveNote() {
  const { t } = useI18n(), { unsaved, refused } = useSession();
  return unsaved || refused ? <p className="save-note" role="status">{t(refused ? 'refused' : 'unsaved')}</p> : null;
}
/** Shown where a page needs an account, a loan, or the other kind of account. */
export function Gate({ title, text, staff, children }: { title?: Key; text?: Key; staff?: boolean; children?: ReactNode }) {
  const { t } = useI18n(), { ready, user } = useSession(), { state, out } = useSignOut();
  if (!ready) return <section className="panel gate" aria-busy="true" />;
  const wrong = !!user && (staff || user.role !== 'user'), h = t(wrong ? 'account' : title ?? (user ? 'firstT' : 'gateT')), p = t(wrong ? (staff ? 'staffOnly' : 'userOnly') : user ? 'firstX' : text ?? 'gateX');
  return (
    <section className="panel gate"><div className="gate-words">
      <div className="head"><div><h1>{h}</h1><p>{p}</p></div><ListenButton text={`${h}. ${p}`} /></div>
      <div className="row">
        {wrong ? <><Button className="big" size="lg" variant="primary" label={t('signOut')} icon={<SignOut size={20} weight="bold" />} isLoading={state === 'busy'} onClick={out} /><Button className="big" size="lg" label={t(staff ? 'navGold' : 'office')} href={staff ? '#/app' : '#/office'} /></>
          : user ? <Button className="big" size="lg" variant="primary" label={t('addPerson')} icon={<Plus size={20} weight="bold" />} href="#/app/add" />
          : <><Button className="big" size="lg" variant="primary" label={t('signUp')} icon={<UserPlus size={20} weight="fill" />} href="#/signup" /><Button className="big" size="lg" label={t('signIn')} icon={<In size={20} weight="bold" />} href="#/signin" /></>}
      </div></div>
      {!wrong && children}
    </section>
  );
}
