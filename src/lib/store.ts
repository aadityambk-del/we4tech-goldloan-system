import { useSyncExternalStore } from 'react';
import type { Lang } from './i18n';
import type { Loan, Price } from './loan';

export interface Payment { id: string; loanId: string; date: string; amount: number; photo?: string }
export interface Item { id: string; loanId: string; name: string; grams: number; photo?: string }
export interface Notice { id: string; loanId: string; name: string; at: number; lang: Lang; text: string; seen: boolean }
export interface Plan { id: string; loanId: string; name: string; monthly: number; months: number; agreed: boolean }
export interface Complaint { id: string; name: string; bank: string; rules: number[]; at: number; asked: boolean }
/** `lang` and `district` are filled only in what staff see. */
export interface SavedLoan extends Loan { lang?: Lang; district?: string }
export interface State {
  price: Price; loans: SavedLoan[]; active: string; lang?: Lang; family: { name: string; phone: string };
  payments: Payment[]; items: Item[]; notices: Notice[]; plans: Plan[]; complaints: Complaint[];
}
export interface User { id: string; name: string; phone: string; role: 'user' | 'bank' | 'gov'; org: string }
export interface Session { ready: boolean; user: User | null; banks: { id: string; name: string }[]; unsaved: boolean; refused?: boolean }
interface Answer { user?: User | null; state?: Omit<State, 'price'>; banks?: Session['banks']; rev?: number; tag?: string; error?: string }
type Change = (s: State) => Partial<State>;

export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
const PRICE = 'taraju.price';
const blank: Omit<State, 'price'> = { loans: [], active: '', family: { name: '', phone: '' }, payments: [], items: [], notices: [], plans: [], complaints: [] };
const typed = (): Price | null => { try { const p = JSON.parse(localStorage.getItem(PRICE) ?? 'null'); return p?.close > 0 && p?.avg30 > 0 ? { close: p.close, avg30: p.avg30, manual: true } : null; } catch { return null; } };

/** What the server last confirmed, and the changes made since. The screen shows both together. */
let base = blank, waiting: Change[] = [], rev = 0, tag = '';
let state: State = { ...blank, price: typed() ?? { close: 1, avg30: 1 } };
let session: Session = { ready: false, user: null, banks: [], unsaved: false };
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());
const listen = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** A change can be applied twice if the first answer was lost, so nothing with the same id is added again. */
const once = (p: Partial<State>) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Array.isArray(v) ? v.filter((x, i) => v.findIndex(y => y.id === x.id) === i) : v])) as Partial<State>;
const redo = () => { state = waiting.reduce<State>((s, f) => ({ ...s, ...once(f(s)), price: s.price }), { ...base, price: state.price }); };

async function call(method: string, path: string, body?: unknown): Promise<Answer> {
  try {
    const r = await fetch('/api' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15_000) });
    if (r.status === 413) return { error: 'big' };
    if (!/json/.test(r.headers.get('content-type') ?? '')) return { error: 'offline' };
    return await r.json();
  } catch { return { error: 'offline' }; }
}
function take(a: Answer) {
  if (a.user === undefined) return;
  const changed = a.user?.id !== session.user?.id || a.tag !== tag || !session.ready;
  if (a.user?.id !== session.user?.id) waiting = [];
  if (a.user) { base = { ...blank, ...a.state }; rev = a.rev!; tag = a.tag!; } else { base = blank; rev = 0; tag = ''; waiting = []; }
  if (changed) { session = { ready: true, user: a.user, banks: a.banks ?? [], unsaved: session.unsaved && !!waiting.length }; redo(); emit(); }
}

let sending: Promise<void> | null = null, timer = 0;
function push(): Promise<void> {
  clearTimeout(timer);
  return (sending ??= (async () => {
    while (waiting.length && session.user) {
      const n = waiting.length, { price: _, ...doc } = state, a = await call('PUT', '/state', { rev, state: doc });
      if (a.error === 'stale') { take(a); continue; } // changed on another device: put these changes on top of that
      if (a.error === 'offline' || a.error === 'server') { set({ unsaved: true }); timer = window.setTimeout(push, 4000); break; }
      if (a.error) { waiting.splice(0, n); redo(); set({ unsaved: false, refused: a.error !== 'out' }); if (a.error === 'out') take({ user: null }); break; }
      waiting.splice(0, n); tag = ''; session = { ...session, unsaved: false }; take(a);
    }
  })().finally(() => { sending = null; }));
}
const set = (s: Partial<Session>) => { session = { ...session, ...s }; emit(); };

export const getState = () => state;
/** Shows a change at once and saves it to the account. A typed gold price stays on this device. */
export function update(fn: Change): boolean {
  const { price, ...rest } = fn(state);
  if (price) { try { if (price.manual) localStorage.setItem(PRICE, JSON.stringify(price)); else localStorage.removeItem(PRICE); } catch { /* it still works until the page closes */ } }
  state = { ...state, ...rest, price: price ?? state.price };
  if (Object.keys(rest).length && session.user) {
    if (session.refused) session = { ...session, refused: false };
    waiting.push(s => { const { price: __, ...r } = fn(s); return r; }); clearTimeout(timer); timer = window.setTimeout(push, 150); }
  emit(); return true;
}
export const useStore = () => useSyncExternalStore(listen, getState);
export const getSession = () => session;
export const useSession = () => useSyncExternalStore(listen, () => session);
/** The loan on screen. Pages that call this are shown only once there is one. */
export const useLoan = () => { const s = useStore(); return s.loans.find(l => l.id === s.active) ?? s.loans[0]; };

const enter = async (path: string, body: object): Promise<{ error?: string; lang?: Lang }> => { const a = await call('POST', path, body); if (a.error) return { error: a.error }; tag = ''; take(a); return { lang: a.state?.lang }; };
export const signIn = (phone: string, pin: string) => enter('/signin', { phone, pin });
export const signUp = (x: { name: string; phone: string; pin: string; lang: Lang; role?: string; org?: string; code?: string; district?: string }) => enter('/signup', x);
/** Saves first, so nothing typed a moment ago is lost. */
export async function signOut() { await push(); const a = await call('POST', '/signout', {}); if (!a.error) take(a); return a.error; }
export async function deleteAccount(pin: string) { const a = await call('POST', '/delete', { pin }); if (!a.error) take(a); return a.error; }

/** Loans typed in before accounts existed move into the first account made on this device. The old sample stays behind. */
export function carryOver() {
  try {
    const old = JSON.parse(localStorage.getItem('taraju.v1') ?? 'null'); localStorage.removeItem('taraju.v1');
    const loans: Loan[] = (old?.loans ?? []).filter((l: Loan) => l.id !== 'sunita'), mine = (x: { loanId: string }) => loans.some(l => l.id === x.loanId); if (!loans.length) return;
    update(s => ({ loans: [...s.loans, ...loans], active: loans[0].id, payments: [...s.payments, ...(old.payments ?? []).filter(mine)], items: [...s.items, ...(old.items ?? []).filter(mine)], family: s.family.phone ? s.family : old.family ?? s.family }));
  } catch { /* nothing usable to move */ }
}

/** Finds out who is signed in, then keeps in step with their other devices and with their bank. */
export function startSession() {
  const look = async () => { if (sending || waiting.length) return; const before = rev, a = await call('GET', '/me'); if (sending || waiting.length || before !== rev) return; if (a.error) { if (!session.ready) set({ ready: true }); } else take(a); };
  void look(); let used = Date.now(), looked = 0; for (const e of ['pointerdown', 'keydown', 'scroll']) addEventListener(e, () => { used = Date.now(); }, { passive: true });
  // Every 4 seconds while someone is using the page, every 30 once it is left open.
  setInterval(() => { const now = Date.now(); if (document.hidden || !session.user || (now - used > 3 * 6e4 && now - looked < 3e4)) return; looked = now; void look(); }, 4000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void look(); else if (waiting.length) void push(); });
  addEventListener('online', () => { void push(); void look(); });
}
