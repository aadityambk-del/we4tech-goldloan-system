// node tools/journey.mjs <base> [outdir] [story|page]: 'story' is the borrower and officer journey, 'page' is scrolling, replay and layout. Both by default.
// Needs TARAJU_DATA, the test server's own data folder. Never point it at the real one: it makes accounts.
// Runs the main journeys in a real browser against BASE. Exits non-zero on the first failure.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const BASE = process.argv[2] ?? 'http://localhost:5181/', OUT = process.argv[3], PART = process.argv[4] ?? 'story page';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] });
if (!process.env.TARAJU_DATA) throw new Error('Set TARAJU_DATA to the test server data folder.');
const CODE = readFileSync(process.env.TARAJU_DATA + '/staff-code.txt', 'utf8').trim(), PIN = String(Math.floor(1e5 + Math.random() * 9e5)), newPhone = () => '7' + String(Math.floor(Math.random() * 1e9)).padStart(9, '0');
// The price services are answered here, so a run never depends on the day's market.
const LIVE = 331728; let online = true;
const errs = []; const watch = p => { p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); };
/** Each person has a browser of their own, as they would in life. */
async function device(viewport = { width: 390, height: 844 }, picked = true) {
  const c = await b.newContext({ viewport, hasTouch: viewport.width < 700 });
  await c.route('https://api.gold-api.com/**', r => (online ? r.fulfill({ json: { price: LIVE, updatedAt: new Date().toISOString() }, headers: { 'access-control-allow-origin': '*' } }) : r.abort()));
  await c.route('https://cdn.jsdelivr.net/npm/@fawazahmed0/**', r => r.fulfill({ json: { xau: { inr: 330000 } }, headers: { 'access-control-allow-origin': '*' } }));
  await c.addInitScript(picked => { if (!sessionStorage.t) { sessionStorage.t = 1; if (!localStorage['taraju.price']) localStorage.setItem('taraju.price', JSON.stringify({ close: 12000, avg30: 12450, manual: true })); if (picked) localStorage.setItem('taraju.picked', '1'); } }, picked);
  return c;
}
const step = async (n, f) => { await f(); console.log('ok  ', n); };
async function signUp(q, name, phone, staff) {
  await q.goto(BASE + (staff ? '#/office' : '#/signup')); const w = q.locator('.sign-box'); await w.waitFor(); if (staff) await w.getByRole('radio', { name: 'I am new here' }).click();
  await w.getByLabel('Your name').fill(name); await w.getByLabel('Mobile number').fill(phone); await w.getByLabel('Choose a 6 digit PIN').fill(PIN);
  if (staff) { await w.getByRole('radio', { name: staff[0], exact: true }).click(); await w.getByLabel('Bank or office name').fill(staff[1]); await w.getByLabel('Staff code').fill(CODE); } else await w.getByLabel('Your district').fill('Pune');
  await w.getByRole('button', { name: 'Create account' }).click(); await w.waitFor({ state: 'detached' });
}
const api = (q, change) => q.evaluate(async c => { const me = await (await fetch('/api/me')).json(); const r = await fetch('/api/state', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rev: me.rev, state: { ...me.state, ...c } }) }); return (await r.json()).state; }, change);
const paper = (q, lines) => q.evaluate(lines => { const c = document.createElement('canvas'); c.width = 900; c.height = 1080; const x = c.getContext('2d'); x.fillStyle = 'white'; x.fillRect(0, 0, 900, 1080); x.fillStyle = 'black'; x.font = '40px Arial'; lines.forEach((l, i) => x.fillText(l, 70, 120 + i * 82)); return c.toDataURL('image/png').split(',')[1]; }, lines).then(d => ({ name: 'paper.png', mimeType: 'image/png', buffer: Buffer.from(d, 'base64') }));

const ctx = await device(undefined, false), p = await ctx.newPage(); watch(p);
const tab = (id, q = p) => q.locator(`[data-tab="${id}"]`), shot = (n, q = p) => OUT && q.screenshot({ path: `${OUT}/${n}.png` });
if (PART.includes('story')) {
const phone = newPhone(), BANK = 'Test Bank ' + phone.slice(-4);
await step('a visitor sees no loans, only a way in', async () => {
  await p.goto(BASE + '#/app'); await p.getByRole('button', { name: 'English' }).click(); await tab('app').getByText('Sign in to check your gold').waitFor(); await p.waitForTimeout(700); await shot('m-gate');
  assert.doesNotMatch(await p.locator('main').innerText(), /Sunita|Imran|Kavita|Sample|Ramesh/i);
});
const desk = await device({ width: 1280, height: 860 }), o = await desk.newPage(); watch(o);
await step('bank staff need the right code', async () => {
  await o.goto(BASE + '#/office'); await o.locator('.sign-box').waitFor(); await o.waitForTimeout(1800); await shot('d-staff', o); await signUp(o, 'Officer One', newPhone(), ['Bank', BANK]);
  await o.getByRole("heading", { name: `No customer has shared a loan with ${BANK} yet.` }).waitFor(); await shot('d-office-empty', o);
});
await step('mistakes in the form are explained', async () => {
  await p.goto(BASE + '#/signup'); const w = p.locator('.sign-box'); await w.getByRole('button', { name: 'Create account' }).click(); await w.getByText('Enter your name.').waitFor();
  await w.getByLabel('Your name').fill('Meera'); await w.getByLabel('Mobile number').fill('123'); await w.getByRole('button', { name: 'Create account' }).click(); await w.getByText('Enter a 10 digit mobile number.').waitFor(); await p.waitForTimeout(400); await shot('m-signup');
});
await step('a new account starts with no loans', async () => { await signUp(p, 'Meera', phone); await tab('app').getByRole('heading', { name: 'Add your gold loan' }).waitFor(); await p.waitForTimeout(700); await shot('m-empty'); });
await step('a photo of a slip is really read, then confirmed step by step', async () => {
  await p.goto(BASE + '#/app/add'); await p.locator('.wizard input[type=file]').waitFor({ state: 'attached' });
  await p.locator('.wizard input[type=file]').setInputFiles(await paper(p, ['GOLD LOAN SLIP', '', 'Net weight: 9.00 gm', 'Purity: 22 K', 'Loan amount: Rs 68,000', 'Total payable at end: Rs 75,000', 'Loan date: 04/05/2026', 'Maturity date: 30/04/2027']));
  await p.getByText('We read your slip').waitFor({ timeout: 60000 });
  assert.equal(await p.locator('.wizard input').inputValue(), '9'); await shot('m-wizard');
  const next = () => p.getByRole('button', { name: 'Next' }).click();
  await next(); assert.equal(await p.getByRole('radio', { name: '22K' }).getAttribute('aria-checked'), 'true'); await next();
  await next(); await p.locator('.wizard .error').waitFor(); // must choose
  await p.getByRole('radio', { name: 'All at the end' }).click(); await next();
  assert.equal(await p.locator('.wizard input').inputValue(), '75,000'); await next();
  await p.getByRole('radio', { name: 'Home, school, health' }).click(); await next(); await next();
  await p.getByLabel('Name', { exact: true }).fill('Meera'); await p.getByRole('button', { name: 'See if my gold is safe' }).click();
  await tab('app').getByText('Your gold is safe at this price.').first().waitFor(); await tab('app').getByText('Trouble starts if gold falls to ₹10,695').first().waitFor(); await p.waitForTimeout(900); await shot('m-gold');
});
await step('the loan is shared only when its owner picks the bank', async () => {
  await o.waitForTimeout(4500); await o.getByRole("heading", { name: `No customer has shared a loan with ${BANK} yet.` }).waitFor();
  await tab('app').getByRole('combobox', { name: 'Bank' }).click(); await p.getByRole('option', { name: BANK }).click(); await o.getByRole('button', { name: 'Warn Meera' }).waitFor({ timeout: 12000 });
});
await step('a bank letter is read and explained', async () => {
  await p.goto(BASE + '#/app/letter'); await tab('app/letter').locator('input[type=file]').setInputFiles(await paper(p, ['Notice', '', 'The value of your gold has fallen', 'Please pay: Rs 9,500', 'On or before: 15/01/2027']));
  await tab('app/letter').getByText('The bank asks for ₹9,500 by 15 January 2027').waitFor({ timeout: 60000 }); await shot('m-letter');
});
await step('rule check writes a complaint', async () => {
  const g = p.locator('.rules li'); await g.nth(0).getByRole('radio', { name: 'Yes' }).click(); await g.nth(1).getByRole('radio', { name: 'No', exact: true }).click(); await g.nth(2).getByRole('radio', { name: 'No', exact: true }).click(); await g.nth(3).getByRole('radio', { name: 'Has not' }).click();
  await p.getByText('2 answers may not follow RBI rules.').waitFor(); await p.getByRole('button', { name: 'Send to the complaints desk' }).click(); await p.getByText('It has not gone to a real government office').waitFor();
});
await step('plan, payment and pieces are saved, and the bank agrees to the plan', async () => {
  await p.goto(BASE + '#/app/pay'); await p.getByRole('button', { name: 'Ask the bank to agree' }).click(); await p.getByText('Your bank can see this plan').waitFor();
  await tab('app/pay').getByLabel('Amount').fill('2500'); await p.getByRole('button', { name: 'Save a payment' }).click(); await tab('app/pay').getByText('₹2,500').waitFor();
  await p.getByLabel('Which piece?').fill('Ring'); await p.getByLabel('Weight now').fill('4.5'); await p.getByRole('button', { name: 'Save this piece' }).click(); await tab('app/pay').getByText('Ring', { exact: true }).waitFor();
  await p.goto(BASE + '#/app/return'); await p.locator('.weigh-back input').fill('4.2'); await tab('app/return').getByText('0.3 g less').waitFor();
  await o.goto(BASE + '#/office/plans'); await o.getByRole('button', { name: 'Agree' }).click({ timeout: 12000 }); await p.goto(BASE + '#/app/pay'); await p.getByText('Your bank agreed to this plan').waitFor({ timeout: 12000 });
});
await step('a warning from the bank reaches the borrower, and the bank sees it was read', async () => {
  await p.goto(BASE + '#/app'); await o.goto(BASE + '#/office'); await o.locator('#drop').fill('20'); await o.waitForTimeout(700); await shot('d-office', o);
  await o.getByRole('button', { name: 'Warn Meera' }).click(); await o.getByRole('button', { name: /^Send in/ }).click(); await p.getByText('Message from your bank').waitFor({ timeout: 12000 });
  // The slider was at 20%, and the gold is safe today: the amount must arrive as an "if", never as a demand.
  const said = await p.locator('.bank-msg').innerText(); assert.match(said, /you do not need to pay more today\. If gold falls 20%, the bank may ask you for about ₹7,680/); await p.getByRole('button', { name: 'I have seen this' }).click();
  await o.goto(BASE + '#/office/notices'); await tab('office/notices', o).getByText('Read', { exact: true }).waitFor({ timeout: 12000 });
});
await step('a loan past the limit is warned with today\'s amount, wherever the slider is', async () => {
  await api(p, { loans: (await p.evaluate(async () => (await (await fetch('/api/me')).json()).state.loans)).flatMap(l => [l, { ...l, id: l.id + 'b', name: 'Kavya', due: 90000 }]) }); await o.goto(BASE + '#/office'); await o.getByText('₹90,000').first().waitFor({ timeout: 12000 });
  await o.locator('#drop').fill('20'); await o.getByRole('button', { name: 'Warn Kavya' }).click(); const text = await o.locator('.preview').innerText(); assert.match(text, /The bank may ask you for about ₹5,850/); assert.doesNotMatch(text, /₹22,680/); await o.getByRole('button', { name: 'Close' }).click();
});
await step('the report carries the loan, a number and a time, and saves as one file', async () => {
  await tab('app').getByRole('link', { name: 'Make my bank report' }).click(); const r = p.locator('.report'); await r.waitFor();
  const text = await r.innerText(); for (const x of ['Taraju', 'Meera', '₹75,000', '₹84,150', 'For the bank officer', 'Ring', '₹2,500', 'agreed in the officer portal', String(new Date().getFullYear())]) assert.ok(text.includes(x), 'report lacks ' + x);
  assert.match(text, /TJ-\d{8}-\d{4}-[0-9A-Z]{4}/); await p.evaluate(() => { navigator.canShare = () => false; });
  const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Share' }).click()]); assert.match(d.suggestedFilename(), /^Taraju-Meera-.*\.html$/); assert.ok(readFileSync(await d.path(), 'utf8').includes('Meera'));
});
await step('government sees the complaint and district totals, with no names on the loans', async () => {
  const c = await device({ width: 1280, height: 860 }), g = await c.newPage(); watch(g); await signUp(g, 'Officer Two', newPhone(), ['Government', 'District office']); await tab('office/districts', g).getByText('Pune').first().waitFor(); await g.waitForTimeout(900); await shot('d-districts', g);
  assert.doesNotMatch(await tab('office/districts', g).innerText(), /Meera/); await g.goto(BASE + '#/office/complaints'); await tab('office/complaints', g).getByText('Meera').first().waitFor(); await c.close();
});
await step('signing out empties the site, and a borrower cannot open the bank side', async () => {
  await p.goto(BASE + '#/office'); await p.getByText('This page needs a staff account.').waitFor(); await p.goto(BASE + '#/app'); await tab('app').getByText('Meera').first().waitFor();
  await p.getByRole('button', { name: /My account/ }).click(); await p.waitForTimeout(400); await shot('m-account'); await p.getByRole('button', { name: 'Sign out' }).click(); await p.waitForFunction(() => location.hash === '#/'); await p.goto(BASE + '#/app'); await tab('app').getByText('Sign in to check your gold').waitFor(); assert.doesNotMatch(await p.locator('main').innerText(), /Meera/);
});
await step('a wrong PIN is refused, and the right one brings the loan back on another device', async () => {
  const c = await device({ width: 1280, height: 860 }), q = await c.newPage(); watch(q); await q.goto(BASE); await q.locator('.nav').getByRole('link', { name: 'Sign in' }).click(); const w = q.locator('.sign-box'); await w.waitFor(); await q.waitForTimeout(1900); await shot('d-signin', q);
  await w.getByLabel('Mobile number').fill(phone); await w.getByLabel('6 digit PIN').fill(PIN === '111111' ? '222222' : '111111'); const n = errs.length; await w.getByLabel('6 digit PIN').press('Enter'); await w.getByText('The number or PIN is wrong.').waitFor(); errs.length = n; // the refusal itself is expected
  await w.getByLabel('6 digit PIN').fill(PIN); await w.getByLabel('6 digit PIN').press('Enter'); await tab('app', q).getByText('Meera').first().waitFor(); await q.waitForTimeout(1200); await shot('d-gold', q);
  await q.reload(); await tab('app', q).getByText('Meera').first().waitFor(); await c.close();
});
await step('a second person sees nothing of the first', async () => { const c = await device(), q = await c.newPage(); watch(q); await signUp(q, 'Farid', newPhone()); await tab('app', q).getByRole('heading', { name: 'Add your gold loan' }).waitFor(); assert.doesNotMatch(await q.locator('main').innerText(), /Meera/); await c.close(); });
await step('a lost connection is said out loud, and the change is saved when it returns', async () => {
  const c = await device(), q = await c.newPage(); watch(q); await signUp(q, 'Lata', newPhone()); await api(q, { loans: [{ id: 'loan-' + phone, name: 'Lata', grams: 9, karat: 22, due: 75000, bullet: true, business: false, start: '', end: '' }] }); await q.reload(); await tab('app/pay', q).getByLabel('Amount').waitFor();
  const n = errs.length; await c.route('**/api/**', r => r.abort()); await tab('app/pay', q).getByLabel('Amount').fill('700'); await q.getByRole('button', { name: 'Save a payment' }).click(); await q.getByText('Not saved yet. Trying again.').first().waitFor(); await c.unroute('**/api/**'); await q.getByText('Not saved yet. Trying again.').waitFor({ state: 'detached', timeout: 12000 }); errs.length = n;
  await q.reload(); await tab('app/pay', q).getByText('₹700').waitFor(); assert.equal(await tab('app/pay', q).getByText('₹700').count(), 1); await c.close();
});
}
if (PART.includes('page')) {
  const desk = await device({ width: 1280, height: 860 }), staff = await desk.newPage(); watch(staff); await signUp(staff, 'Officer', newPhone(), ['Bank', 'Page Bank']);
  const gdev = await device({ width: 1280, height: 860 }), gp = await gdev.newPage(); watch(gp); await signUp(gp, 'Officer', newPhone(), ['Government', 'Office']);
  await p.goto(BASE); await p.evaluate(() => localStorage.setItem('taraju.picked', '1')); await signUp(p, 'Meera', newPhone());
  const bankId = await p.evaluate(async () => (await (await fetch('/api/me')).json()).banks.find(b => b.name === 'Page Bank').id);
  await api(p, { loans: [{ id: 'l' + Date.now(), name: 'Meera', bankId, grams: 9, karat: 22, due: 75000, bullet: true, business: false, start: '2026-05-04', end: '' }] });
await step('replaying the year takes a loan from Safe to Act now', async () => {
  const q = await ctx.newPage(); watch(q); await q.setViewportSize({ width: 1280, height: 860 }); await q.goto(BASE + '#/market'); await q.locator('.home .ticket').waitFor();
  await q.evaluate(() => { window.seen = []; const el = document.querySelector('.home .ticket'); new MutationObserver(() => { const v = el.dataset.status; if (window.seen.at(-1) !== v) window.seen.push(v); }).observe(el, { attributes: true }); });
  await tab('market', q).getByRole('button', { name: 'Replay the year' }).click(); await q.waitForTimeout(4500); if (OUT) await q.screenshot({ path: OUT + '/replay.png' });
  await tab('market', q).getByRole('button', { name: 'Replay the year' }).waitFor({ timeout: 9000 });
  const seen = await q.evaluate(() => window.seen); assert.ok(seen.includes('safe')); assert.ok(seen.includes('careful')); assert.equal(seen.at(-1), 'act');
  await tab('market', q).getByRole('button', { name: 'Candles' }).click(); await tab('market', q).getByRole('button', { name: '3M' }).click(); await q.waitForTimeout(400); if (OUT) await q.screenshot({ path: OUT + '/candles.png' }); await q.close();
});
await step('scrolling alone moves through every tab in order, and back', async () => {
  await Promise.all([[1280, 800], [390, 844]].map(async ([w, h]) => {
    const q = await ctx.newPage(); watch(q); await q.setViewportSize({ width: w, height: h }); await q.goto(BASE + '#/'); await q.locator('[data-tab="app/letter"]').waitFor(); await q.waitForTimeout(500);
    const run = dir => q.evaluate(async d => { const seen = [location.hash], end = document.documentElement.scrollHeight; for (let y = 0; y <= end; y += 160) { scrollBy(0, 160 * d); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); if (seen.at(-1) !== location.hash) seen.push(location.hash); } return seen.map(x => x.slice(2)); }, dir);
    const all = ['', 'market', 'app', 'app/pay', 'app/return', 'app/new', 'app/letter'];
    assert.deepEqual(await run(1), all); assert.deepEqual(await run(-1), [...all].reverse()); await q.close();
  }));
});
await step('the live price shows, a typed price wins, and the saved price covers a lost connection', async () => {
  const q = await ctx.newPage(); watch(q); await q.setViewportSize({ width: 1280, height: 860 }); await q.goto(BASE + '#/market'); const tag = q.locator('.home .mc .src'); assert.equal(await tag.innerText(), 'Your price');
  await q.goto(BASE + '#/app'); await tab('app', q).getByRole('button', { name: 'Change gold price' }).click(); await q.getByRole('button', { name: 'Use the live price' }).click();
  await q.goto(BASE + '#/market'); await q.waitForFunction(() => document.querySelector('.home .mc .src')?.textContent === 'Live'); assert.match(await q.locator('.home .tbl').nth(1).innerText(), /₹12,265/); assert.ok((await q.locator('.home > .fine').innerText()).includes('Updated at'));
  if (OUT) await q.screenshot({ path: OUT + '/live.png' });
  const before = errs.length; online = false; await q.reload(); await q.waitForFunction(() => document.querySelector('.home .mc .src')?.textContent === 'Last saved'); online = true; errs.length = before; // the refused request itself is expected
  await q.close();
});
await step('a tab click lands on its part, a refresh stays there, Back returns', async () => {
  const q = await ctx.newPage(); watch(q); await q.setViewportSize({ width: 1280, height: 800 }); await q.goto(BASE + '#/');
  const at = async id => { await q.waitForFunction(i => { const r = document.querySelector(`[data-tab="${i}"]`)?.getBoundingClientRect(); return r && r.top >= 60 && r.top < 150 && location.hash === '#/' + i; }, id, { timeout: 5000 }); };
  await q.locator('.nav').getByRole('link', { name: 'Bank letter' }).click(); await at('app/letter'); assert.equal(await q.locator('.nav [aria-current]').innerText(), 'Bank letter');
  await q.reload(); await at('app/letter'); await q.locator('.nav').getByRole('link', { name: 'For banks and government' }).click(); await q.getByText('This page needs a staff account.').waitFor(); assert.equal(await q.locator('[data-tab]').count(), 0); await q.goBack(); await at('app/letter');
  await staff.goto(BASE + '#/office'); await staff.getByRole('heading', { name: /borrowers would be asked to pay/ }).waitFor({ timeout: 12000 }); assert.equal(await staff.locator('[data-tab]').count(), 1); await staff.locator('.side').getByRole('link', { name: 'Payment plans' }).click(); await tab('office/plans', staff).waitFor(); assert.equal(await staff.locator('[data-tab]').count(), 1);
  await q.evaluate(() => { document.querySelector('[data-tab="market"]').style.paddingBottom = '300px'; }); await q.waitForTimeout(200); await at('app/letter'); await q.close();
});
await Promise.all([['', 'hi'], ['market', 'hi'], ['app', 'mr'], ['app/new', 'gu'], ['app/pay', 'hi'], ['app/letter', 'gu'], ['app/return', 'mr'], ['app/report', 'hi'], ['office', 'hi'], ['office/districts', 'gu'], ['signin', 'gu'], ['signup', 'hi'], ['staff', 'mr'], ['out', 'mr']].map(([r, lang]) =>
  step(`no sideways scroll at 360px: /${r} ${lang}`, async () => { const fresh = /sign|staff|out/.test(r) ? await device() : null, q = await (fresh ?? (r === 'office' ? desk : r.startsWith('office') ? gdev : ctx)).newPage(); watch(q); await q.setViewportSize({ width: 360, height: 760 }); await q.goto(BASE); await q.evaluate(l => localStorage.setItem('taraju.lang', l), lang); await q.goto(BASE + '?r#/' + ({ staff: 'office', out: 'app' }[r] ?? r)); await q.waitForTimeout(700); const x = await q.evaluate(() => { scrollTo(500, 0); return Math.max(scrollX, document.documentElement.scrollWidth - innerWidth); }); if (OUT) await q.screenshot({ path: `${OUT}/s-${r.replace('/', '-') || 'home'}.png` }); await q.close(); await fresh?.close(); assert.ok(x <= 0, `overflow ${x}px`); })));
}
assert.deepEqual(errs, []); console.log('no console errors');
await b.close();
