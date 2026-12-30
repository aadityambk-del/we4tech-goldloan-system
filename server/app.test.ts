// @ts-nocheck
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { createApp } from './app.mjs';
let dir, app, server, base, n = 0; const code = () => readFileSync(join(dir, 'staff-code.txt'), 'utf8').trim(), num = () => '98' + String(10000000 + n++);
beforeAll(async () => { dir = mkdtempSync(join(tmpdir(), 'taraju-')); app = createApp({ dir }); await app.begin(); server = createServer((q, s) => app.handle(q, s)); await new Promise(r => server.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + server.address().port; });
afterAll(() => { server.close(); app.db.close(); rmSync(dir, { recursive: true }); });
function person() { let cookie = ''; const call = async (m, path, body, extra = {}) => { const r = await fetch(base + path, { method: m, headers: { 'content-type': 'application/json', cookie, ...extra }, body: body && JSON.stringify(body) }); const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0]; return { status: r.status, set: c, ...(await r.json()) }; }; return { call, get cookie() { return cookie; } }; }
const join_ = async (x = {}) => { const p = person(), phone = num(); const r = await p.call('POST', '/signup', { phone, pin: '482913', name: 'Asha', lang: 'mr', ...x }); return { ...p, phone, r }; };
const loan = (id, x = {}) => ({ id, name: 'Asha', lender: '', grams: 9, karat: 22, due: 75000, bullet: true, business: false, start: '2026-05-04', end: '', ...x });

test('sign up, sign out, sign in again and find the same loan', async () => {
  const a = await join_(); expect(a.r.status).toBe(200); expect(a.r.state.loans).toEqual([]); expect(a.r.set).toMatch(/HttpOnly; SameSite=Strict/);
  const s = await a.call('PUT', '/state', { rev: a.r.rev, state: { ...a.r.state, loans: [loan('loan-a')], active: 'loan-a' } }); expect(s.state.loans[0].due).toBe(75000);
  const old = a.cookie; await a.call('POST', '/signout', {}); expect((await a.call('GET', '/me')).user).toBe(null); expect((await a.call('GET', '/me', undefined, { cookie: old })).user).toBe(null);
  const again = await a.call('POST', '/signin', { phone: a.phone, pin: '482913' }); expect(again.state.loans[0].id).toBe('loan-a'); expect(JSON.stringify(again)).not.toMatch(/salt|"pin"/);
});
test('refuses bad numbers, bad PINs, repeats, other websites and signed-out saves', async () => {
  const p = person(); expect((await p.call('POST', '/signup', { phone: '12345', pin: '482913', name: 'A' })).error).toBe('phone'); expect((await p.call('POST', '/signup', { phone: num(), pin: '12', name: 'A' })).error).toBe('pin');
  const a = await join_(); expect((await p.call('POST', '/signup', { phone: '+91 ' + a.phone, pin: '482913', name: 'B' })).error).toBe('taken');
  expect((await p.call('POST', '/signin', { phone: a.phone, pin: '482913' }, { origin: 'https://evil.example' })).status).toBe(403); expect((await p.call('PUT', '/state', { state: {} })).status).toBe(401);
});
test('locks after five wrong PINs, even when sent together', async () => {
  const a = await join_(), p = person(), r = await Promise.all(Array.from({ length: 12 }, (_, i) => p.call('POST', '/signin', { phone: a.phone, pin: String(100000 + i) })));
  expect(r.filter(x => x.status === 401).length).toBe(5); expect((await p.call('POST', '/signin', { phone: a.phone, pin: '482913' })).error).toBe('locked');
});
test('staff need the code, and a customer cannot make themself staff', async () => {
  expect((await join_({ role: 'bank', org: 'A Bank', code: 'WRONG' })).r.error).toBe('code'); const a = await join_({ role: 'admin' }); expect(a.r.user.role).toBe('user');
});
test('a bank sees only loans shared with it, warns the right person and agrees a plan', async () => {
  const bank = await join_({ role: 'bank', org: 'First Bank', code: code() }), other = await join_({ role: 'bank', org: 'Second Bank', code: code() }), a = await join_(), bankId = a.r.banks.find(b => b.name === 'First Bank').id;
  let s = await a.call('PUT', '/state', { rev: a.r.rev, state: { ...a.r.state, loans: [loan('loan-s', { bankId }), loan('loan-p')], plans: [{ id: 'plan-1', loanId: 'loan-s', name: 'Asha', monthly: 2000, months: 6, agreed: true }] } });
  expect(s.state.plans[0].agreed).toBe(false); // only the bank can agree
  let b = await bank.call('GET', '/me'); expect(b.state.loans.map(l => l.id)).toEqual(['loan-s']); expect(b.state.loans[0].owner).toBeUndefined(); expect(b.state.loans[0].lang).toBe('mr'); expect((await other.call('GET', '/me')).state.loans).toEqual([]);
  await other.call('PUT', '/state', { state: { notices: [{ id: 'note-x', loanId: 'loan-s', text: 'hi' }], plans: [{ id: 'plan-1', loanId: 'loan-s', agreed: true }] } }); s = await a.call('GET', '/me'); expect(s.state.notices).toEqual([]); expect(s.state.plans[0].agreed).toBe(false);
  await bank.call('PUT', '/state', { state: { notices: [{ id: 'note-1', loanId: 'loan-s', text: 'Please visit' }, { id: 'note-2', loanId: 'loan-p', text: 'no' }], plans: [{ id: 'plan-1', loanId: 'loan-s', agreed: true }] } });
  s = await a.call('GET', '/me'); expect(s.state.notices.map(x => x.id)).toEqual(['note-1']); expect(s.state.plans[0].agreed).toBe(true);
  await a.call('PUT', '/state', { rev: s.rev, state: { ...s.state, notices: [{ ...s.state.notices[0], seen: true }] } }); b = await bank.call('GET', '/me'); expect(b.state.notices[0].seen).toBe(true);
});
test('government sees complaints, and loans without names', async () => {
  const gov = await join_({ role: 'gov', org: 'District office', code: code() }), a = await join_({ district: 'Pune' });
  await a.call('PUT', '/state', { rev: a.r.rev, state: { ...a.r.state, loans: [loan('loan-g', { name: 'Secret Name' })], complaints: [{ id: 'comp-1', name: 'Asha', bank: 'X', rules: [1, 9] }] } });
  const g = await gov.call('GET', '/me'), l = g.state.loans.filter(x => x.district === 'Pune'); expect(l.length).toBe(1); expect(JSON.stringify(g.state.loans)).not.toMatch(/Secret|loan-g/); expect(g.state.complaints.find(c => c.id === 'comp-1').rules).toEqual([1]);
});
test('a stale save is refused, another person\'s loan id is refused, and junk is cleaned', async () => {
  const a = await join_(), b = await join_(), ok = await a.call('PUT', '/state', { rev: a.r.rev, state: { ...a.r.state, loans: [loan('loan-z', { due: 'x', karat: 99, extra: 1 })], items: [{ id: 'item-1', loanId: 'loan-z', name: 'Ring', grams: 4, photo: 'javascript:alert(1)' }] } });
  expect(ok.state.loans[0]).toMatchObject({ due: 0, karat: 22 }); expect(ok.state.loans[0].extra).toBeUndefined(); expect(ok.state.items[0].photo).toBeUndefined();
  const stale = await a.call('PUT', '/state', { rev: a.r.rev, state: a.r.state }); expect(stale.status).toBe(409); expect(stale.state.loans.length).toBe(1);
  expect((await b.call('PUT', '/state', { rev: b.r.rev, state: { ...b.r.state, loans: [loan('loan-z')] } })).status).toBe(400);
});
test('guessing the staff code stops working after ten tries, even with the right one', async () => {
  const r = []; for (let i = 0; i < 10; i++) r.push((await join_({ role: 'gov', org: 'X', code: 'BAD' + i })).r.error); expect(r.at(-1)).toMatch(/code|locked/); expect((await join_({ role: 'gov', org: 'X', code: code() })).r.error).toBe('locked');
});
test('an account can be deleted with its PIN, and a PIN can be reset', async () => {
  const a = await join_(); expect((await a.call('POST', '/delete', { pin: '000000' })).status).toBe(401); expect(await app.setPin(a.phone, '777888')).toBe(true); expect((await a.call('GET', '/me')).user).toBe(null);
  expect((await a.call('POST', '/signin', { phone: a.phone, pin: '777888' })).status).toBe(200); expect((await a.call('POST', '/delete', { pin: '777888' })).status).toBe(200); expect((await a.call('POST', '/signin', { phone: a.phone, pin: '777888' })).error).toBe('wrong');
});
