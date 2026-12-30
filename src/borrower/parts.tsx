import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Camera, CheckCircle, Copy, WhatsappLogo } from '@phosphor-icons/react';
import { useToast } from '@astryxdesign/core/Toast';
import { useI18n } from '../lib/i18n';
import { scan, shrink, type Found } from '../lib/scan';

/** Big number entry for thumbs. Local text state, so half-typed values such as "2." survive. */
export function Amount({ label, value, onChange, unit, prefix, step, wide }: { label: string; value: number | undefined; onChange: (n: number | undefined) => void; unit?: string; prefix?: string; step?: number; wide?: boolean }) {
  const id = useId();
  const show = (n?: number) => (n === undefined || Number.isNaN(n) ? '' : prefix ? n.toLocaleString('en-IN') : String(n));
  const [text, setText] = useState(show(value));
  const typed = useRef(value);
  useEffect(() => { if (value !== typed.current) { typed.current = value; setText(show(value)); } }, [value]);
  const bump = (d: number) => { const n = Math.max(0, Math.round(((value ?? 0) + d) * 100) / 100); typed.current = n; setText(show(n)); onChange(n); };
  return (
    <div className={'amount' + (wide ? ' amount-wide' : '')}>
      <label htmlFor={id}>{label}</label>
      <div className="amount-box">
        {step && <button type="button" onClick={() => bump(-step)} aria-label={`${label} −${step}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg></button>}
        {prefix && <span aria-hidden="true">{prefix}</span>}
        <input id={id} inputMode="decimal" autoComplete="off" value={text} placeholder="0" onBlur={() => setText(show(value))}
          onChange={e => {
            const raw = e.target.value.replace(/[^\d.]/g, ''); const n = raw === '' ? undefined : Number(raw);
            if (n !== undefined && Number.isNaN(n)) return;
            setText(raw); typed.current = n; onChange(n);
          }} />
        {unit && <span>{unit}</span>}
        {step && <button type="button" onClick={() => bump(step)} aria-label={`${label} +${step}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg></button>}
      </div>
    </div>
  );
}

export function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string; icon?: ReactNode }[]; value?: T; onChange: (v: T) => void }) {
  return (
    <div className="choices" role="radiogroup" aria-label={label}>
      {options.map(o => (
        <button type="button" key={o.value} role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}>
          {o.icon}<span>{o.label}</span>{value === o.value && <CheckCircle weight="fill" className="tick" aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}

export function PhotoButton({ label, onFile, primary, done }: { label: string; onFile: (f: File) => void; primary?: boolean; done?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={ref} type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />
      <Button className="big" size="lg" variant={primary ? 'primary' : 'secondary'} label={label} icon={done ? <CheckCircle size={20} weight="fill" /> : <Camera size={20} weight="fill" />} onClick={() => ref.current?.click()} />
    </>
  );
}

/** Photo, progress and failure for any paper the app reads. */
export function PaperReader({ photoLabel, onFound, children }: { photoLabel: string; onFound: (f: Found, ok: boolean) => void; children?: ReactNode }) {
  const { t } = useI18n();
  const [pct, setPct] = useState<number | null>(null), [src, setSrc] = useState('');
  const run = async (img: Blob, url: string) => {
    setSrc(url); setPct(0);
    let f: Found = {};
    try { f = await scan(img, setPct); } catch { /* No network for the reader files, or an unreadable image: fall through to typing. */ }
    setPct(null);
    onFound(f, Object.keys(f).length > 0);
  };
  if (pct !== null) return (
    <div className="reading" role="status">
      <div className="paper"><img src={src} alt="" /><i /></div>
      <strong>{t('reading')}</strong>
      <progress max={1} value={pct} aria-label={t('reading')} />
    </div>
  );
  return (
    <div className="reader">
      <PhotoButton primary label={photoLabel} onFile={f => run(f, URL.createObjectURL(f))} />
      {children}
      <p className="fine">{t('privacy')}</p>
    </div>
  );
}

export function Letter({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  const { t } = useI18n(), toast = useToast();
  return (
    <section className="letter">
      <h2>{title}</h2>
      <p>{body}</p>
      <div className="row">
        <Button className="big" size="lg" variant="primary" label={t('whatsapp')} icon={<WhatsappLogo size={20} weight="fill" />} href={'https://wa.me/?text=' + encodeURIComponent(body)} target="_blank" rel="noreferrer" />
        <Button className="big" size="lg" label={t('copy')} icon={<Copy size={20} />} onClick={() => navigator.clipboard.writeText(body).then(() => toast({ body: t('copied') }), () => {})} />
        {children}
      </div>
    </section>
  );
}
export const usePhoto = () => { const [photo, set] = useState<string>(); return { photo, clear: () => set(undefined), take: (f: File) => shrink(f).then(set, () => set(undefined)) }; };
