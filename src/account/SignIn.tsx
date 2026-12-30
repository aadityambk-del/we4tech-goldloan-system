import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Bank, Buildings, Eye, EyeSlash } from '@phosphor-icons/react';
import { ListenButton } from '../Chrome';
import { Choice } from '../borrower/parts';
import { rupees, useI18n, type Key } from '../lib/i18n';
import { useMarket } from '../lib/prices';
import { carryOver, signIn, signUp } from '../lib/store';
import { SourceTag } from '../market/Source';

const ERR: Record<string, Key> = { phone: 'ePhone', pin: 'ePin', name: 'eName', wrong: 'eWrong', locked: 'eLocked', taken: 'eTaken', code: 'eCode', org: 'eOrg' };

/** The real gold price of the last year, drawn once behind the form. */
function Year() {
  const { all } = useMarket();
  const d = useMemo(() => {
    const c = all.map(x => x.close), lo = Math.min(...c), hi = Math.max(...c);
    return c.map((v, i) => `${i ? 'L' : 'M'}${((i / (c.length - 1)) * 1000).toFixed(1)} ${(300 - ((v - lo) / (hi - lo)) * 280).toFixed(1)}`).join('');
  }, [all]);
  return <svg className="sign-year" viewBox="0 0 1000 320" preserveAspectRatio="none" aria-hidden="true"><path className="sign-fill" d={`${d}L1000 320L0 320Z`} /><path className="sign-line" d={d} vectorEffect="non-scaling-stroke" /></svg>;
}

/** One window for signing in and for making an account. Staff get the same window with their own fields. */
export function SignBox({ staff, start = 'in' }: { staff?: boolean; start?: 'in' | 'up' }) {
  const { t, lang, setLang } = useI18n();
  const [mode, setMode] = useState(start), [f, setF] = useState({ name: '', phone: '', pin: '', district: '', org: '', code: '' }), [role, setRole] = useState<'bank' | 'gov'>('bank');
  const [show, setShow] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const up = mode === 'up', put = (k: keyof typeof f) => (v: string) => { setErr(''); setF(x => ({ ...x, [k]: v })); };
  const title = t(staff ? 'staffT' : up ? 'signUpT' : 'signInT'), text = t(staff && up ? 'staffX' : up ? 'signUpX' : 'signInX');
  const status = (k: string) => (err === k ? { type: 'error' as const, message: t(ERR[k]) } : undefined);
  const send = async (e: FormEvent) => {
    e.preventDefault(); if (busy) return;
    const phone = f.phone.replace(/\D/g, '').slice(-10);
    const bad = up && !f.name.trim() ? 'name' : !/^[6-9]\d{9}$/.test(phone) ? 'phone' : up && staff && !f.org.trim() ? 'org' : !/^\d{6}$/.test(f.pin) ? 'pin' : '';
    if (bad) { setErr(bad); return; }
    setBusy(true);
    const r = up ? await signUp({ name: f.name.trim(), phone, pin: f.pin, lang, ...(staff ? { role, org: f.org.trim(), code: f.code.trim() } : { district: f.district.trim() }) }) : await signIn(phone, f.pin);
    if (r.error) { setBusy(false); setErr(r.error); return; }
    if (up && !staff) carryOver();
    if (!up && !staff && r.lang) setLang(r.lang);
  };
  const swap = (v: 'in' | 'up') => { setErr(''); setMode(v); };
  return (
      <div className="sign-box">
        <div className="head"><div><h1>{title}</h1><p>{text}</p></div><ListenButton text={`${title}. ${text}`} /></div>
        <Choice label={title} value={mode} onChange={swap} options={[{ value: 'in', label: t('haveAcc') }, { value: 'up', label: t('newHere') }]} />
        <form onSubmit={send} noValidate key={mode}>
          {up && <TextInput size="lg" label={t('myName')} autoComplete="name" value={f.name} onChange={put('name')} status={status('name')} />}
          <TextInput size="lg" type="tel" inputMode="numeric" autoComplete="username" label={t('myPhone')} value={f.phone} onChange={put('phone')} status={status('phone') ?? status('taken')} />
          {up && staff && <>
            <div className="field"><span>{t('workAt')}</span><Choice label={t('workAt')} value={role} onChange={setRole} options={[{ value: 'bank', label: t('orgBank'), icon: <Bank /> }, { value: 'gov', label: t('orgGov'), icon: <Buildings /> }]} /></div>
            <TextInput size="lg" label={t('orgName')} autoComplete="organization" value={f.org} onChange={put('org')} status={status('org')} />
            <TextInput size="lg" label={t('staffCode')} autoComplete="off" autoCapitalize="characters" value={f.code} onChange={put('code')} status={status('code')} />
          </>}
          <div className="sign-pin">
            <TextInput size="lg" type={show ? 'text' : 'password'} inputMode="numeric" autoComplete={up ? 'new-password' : 'current-password'} label={t(up ? 'pinNew' : 'pin')} description={up ? t('pinHelp') : undefined} value={f.pin} onChange={v => put('pin')(v.replace(/\D/g, '').slice(0, 6))} status={status('pin')} />
            <Button size="lg" variant="ghost" isIconOnly label={t(show ? 'pinHide' : 'pinShow')} icon={show ? <EyeSlash size={22} /> : <Eye size={22} />} onClick={() => setShow(!show)} />
          </div>
          {up && !staff && <TextInput size="lg" label={t('district')} description={t('districtX')} autoComplete="address-level2" value={f.district} onChange={put('district')} />}
          {err && !['name', 'phone', 'taken', 'org', 'code', 'pin'].includes(err) && <p className="error" role="alert">{t(ERR[err] ?? 'eOffline')}</p>}
          <Button className="big" size="lg" type="submit" variant="primary" isLoading={busy} label={t(up ? 'signUp' : 'signIn')} />
        </form>
        <a className="sign-other" href={staff ? '#/signin' : '#/office'}>{t(staff ? 'borrower' : 'staffT')}</a>
      </div>
  );
}
export function SignIn({ start }: { start?: 'in' | 'up' }) {
  const { t } = useI18n(), m = useMarket();
  return <main className="sign"><Year /><SignBox start={start} /><p className="sign-price"><b>{rupees(m.price)}</b> <span>{t('goldPrice')}</span> <SourceTag /></p></main>;
}
