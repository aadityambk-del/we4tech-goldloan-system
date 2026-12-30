// Makes the README pictures from the running site: TARAJU_DATA=<test folder> node tools/readme.mjs http://localhost:5181/ <work folder> [scale, story or app for just that one]
// Needs ffmpeg and Chrome. Like tools/journey.mjs it makes accounts, so never point it at the real data folder.
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const [BASE, WORK, ONLY] = process.argv.slice(2), OUT = 'docs'; mkdirSync(OUT, { recursive: true });
if (!process.env.TARAJU_DATA || !WORK) throw new Error('Set TARAJU_DATA and give a work folder.');

// Banner: the landing story, with the site's own numbers.
const vite = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { story, LOAN } = await vite.ssrLoadModule('/src/landing/numbers.ts'); await vite.close();
const L = 640, R = 1130, T = 92, B = 372, lo = 80e3, hi = 118e3, X = i => +(L + (i / (story.n - 1)) * (R - L)).toFixed(1), Y = v => +(B - ((v - lo) / (hi - lo)) * (B - T)).toFixed(1);
const line = story.cover.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join(''), due = Y(LOAN.due), area = `${line}L${R} ${due}L${L} ${due}Z`, rs = n => '₹' + Math.round(n).toLocaleString('en-IN');
const C = { dark: { ground: '#000000', ink: '#f6f6f6', soft: '#a6a6a6', line: '#262626', gold: '#e3b655', on: '#0b1729', up: '#37c48c', down: '#f0636f', mark: '#ffffff', pen: '#000000' }, light: { ground: '#f2f5f9', ink: '#0f1d33', soft: '#4d5c73', line: '#d3dbe6', gold: '#c08a1e', on: '#0f1d33', up: '#0a7f52', down: '#cb3440', mark: '#0f1d33', pen: '#e3b655' } };
for (const [mode, c] of Object.entries(C)) writeFileSync(`${OUT}/banner-${mode}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 440" role="img" aria-label="Taraju. Know before your gold is at risk. A ${rs(LOAN.due)} loan against 9 grams of gold: Taraju warns ${story.early} days before the gold stops covering it.">
<style>
text { font-family: Inter, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; fill: ${c.ink}; }
.soft { fill: ${c.soft}; font-size: 17px; }
.draw { stroke-dasharray: 1; animation: draw 12s cubic-bezier(.45,.05,.35,1) infinite; }
.fill { animation: fill 12s linear infinite; }
.warn { animation: warn 12s ease-out infinite; } .cross { animation: cross 12s ease-out infinite; } .gap { animation: gap 12s ease-out infinite; }
@keyframes draw { 0% { stroke-dashoffset: 1; opacity: 1; } 38%, 95% { stroke-dashoffset: 0; opacity: 1; } 99% { stroke-dashoffset: 0; opacity: 0; } 100% { stroke-dashoffset: 1; opacity: 0; } }
@keyframes fill { 0%, 34% { opacity: 0; } 44%, 95% { opacity: 1; } 99%, 100% { opacity: 0; } }
@keyframes cross { 0%, 42% { opacity: 0; } 47%, 95% { opacity: 1; } 99%, 100% { opacity: 0; } }
@keyframes warn { 0%, 50% { opacity: 0; } 55%, 95% { opacity: 1; } 99%, 100% { opacity: 0; } }
@keyframes gap { 0%, 57% { opacity: 0; } 62%, 95% { opacity: 1; } 99%, 100% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .draw, .fill, .warn, .cross, .gap { animation: none; } }
</style>
<clipPath id="above"><rect x="${L}" y="0" width="${R - L}" height="${due}"/></clipPath><clipPath id="below"><rect x="${L}" y="${due}" width="${R - L}" height="200"/></clipPath>
<rect width="1280" height="440" rx="14" fill="${c.ground}"/>
<g transform="translate(56 58) scale(1.35)"><rect width="32" height="32" rx="7" fill="${c.mark}"/><path d="M7 20.5l5.2-6 4.3 3.6L25 9M7 25h18" fill="none" stroke="${c.pen}" stroke-width="2.6"/></g>
<text x="114" y="89" font-size="29" font-weight="600">Taraju</text>
<g font-size="62" font-weight="650" letter-spacing="-2"><text x="54" y="204">Know before</text><text x="54" y="272">your gold is at risk</text></g>
<text x="56" y="326" font-size="22" style="fill:${c.soft}">Watches the gold price against your loan</text><text x="56" y="356" font-size="22" style="fill:${c.soft}">and warns you early.</text>
${[80, 90, 100, 110].map(k => `<path d="M${L} ${Y(k * 1e3)}H${R}" stroke="${c.line}"/><text class="soft" x="${R + 14}" y="${Y(k * 1e3) + 6}">${rs(k * 1e3)}</text>`).join('')}
<g class="fill"><path d="${area}" fill="${c.up}" opacity=".16" clip-path="url(#above)"/><path d="${area}" fill="${c.down}" opacity=".42" clip-path="url(#below)"/></g>
<path d="M${L} ${due}H${R}" stroke="${c.ink}" stroke-width="2.5"/><text x="${L + 6}" y="${due + 25}" font-size="17">Loan ${rs(LOAN.due)}</text>
<path class="draw" pathLength="1" d="${line}" fill="none" stroke="${c.gold}" stroke-width="3.5" stroke-linejoin="round"/>
<g class="cross"><path d="M${X(story.cross)} 66V${B}" stroke="${c.down}" stroke-width="2" stroke-dasharray="6 6"/><rect x="${X(story.cross) - 66}" y="34" width="132" height="32" rx="7" fill="${c.down}"/><text x="${X(story.cross)}" y="56" font-size="17" font-weight="600" text-anchor="middle" style="fill:${mode === 'dark' ? c.on : '#fff'}">Past the limit</text></g>
<g class="warn"><path d="M${X(story.warn)} 66V${B}" stroke="${c.gold}" stroke-width="2" stroke-dasharray="6 6"/><rect x="${X(story.warn) - 66}" y="34" width="132" height="32" rx="7" fill="${c.gold}"/><text x="${X(story.warn)}" y="56" font-size="17" font-weight="600" text-anchor="middle" style="fill:${c.on}">Taraju warns</text></g>
<text class="gap" x="${(X(story.warn) + X(story.cross)) / 2}" y="89" font-size="18" font-weight="600" text-anchor="middle">${story.early} days</text>
<text class="soft" x="${L}" y="412">An example loan on real gold prices, August to December 2026</text>
</svg>
`);

// Recordings and stills of the site.
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] }), CODE = readFileSync(process.env.TARAJU_DATA + '/staff-code.txt', 'utf8').trim();
const device = async (w, h, mode = 'light', scale = 1) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale }); await c.addInitScript(m => { if (sessionStorage.t) return; sessionStorage.t = 1; localStorage['taraju.look'] = m; localStorage['taraju.lang'] = 'en'; localStorage['taraju.picked'] = '1'; }, mode); return c; };
const join = async (c, x) => { const r = await c.request.post(BASE + 'api/signup', { data: { name: 'Meera', phone: '7' + String(Math.floor(Math.random() * 1e9)).padStart(9, '0'), pin: String(Math.floor(1e5 + Math.random() * 9e5)), lang: 'en', ...x } }); if (!r.ok()) throw new Error(await r.text()); return r.json(); };
const gif = (args, filter, out) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args, '-filter_complex', `${filter},split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`, '-loop', '0', `${OUT}/${out}`]);
const dir = n => { const d = `${WORK}/${n}`; mkdirSync(d, { recursive: true }); return d; }, no = i => String(i).padStart(4, '0');

// The scale on the first screen, dragged from today back through the year and home again.
async function scaleClip() {
  const d = dir('scale'), c = await device(1280, 800, 'dark'), p = await c.newPage(); await p.goto(BASE); await p.waitForTimeout(5500);
  const r = await p.locator('.year-plot').boundingBox(), y = r.y + r.height / 2, N = 96, ease = k => (1 - Math.cos(Math.PI * k)) / 2; let i = 0;
  const shot = () => p.screenshot({ path: `${d}/${no(i++)}.png` }), to = k => p.mouse.move(r.x + r.width * k, y);
  for (let k = 0; k < 10; k++) await shot();
  await to(1); await p.mouse.down();
  for (let k = 1; k <= N; k++) { const q = k / N; await to(q < 0.5 ? 1 - 0.9 * ease(q * 2) : 0.1 + 0.9 * ease(q * 2 - 1)); await p.waitForTimeout(40); await shot(); }
  await p.mouse.up(); for (let k = 0; k < 14; k++) await shot();
  gif(['-framerate', '14', '-i', `${d}/%04d.png`], '[0]scale=880:-1:flags=lanczos', 'scale.gif'); await c.close();
}
async function storyClip() {
  const d = dir('story'), c = await device(1280, 720), p = await c.newPage(); await p.goto(BASE); await p.waitForTimeout(2000);
  const H = await p.evaluate(() => { const s = document.querySelector('.story'); return s.offsetTop + s.offsetHeight - innerHeight; }), N = 165; let i = 0;
  const shot = () => p.screenshot({ path: `${d}/${no(i++)}.png` });
  for (let k = 0; k < 10; k++) await shot();
  for (let k = 0; k <= N; k++) { await p.evaluate(y => scrollTo(0, y), (H * 0.97 * k) / N); await p.waitForTimeout(50); await shot(); }
  for (let k = 0; k < 20; k++) await shot();
  gif(['-framerate', '14', '-i', `${d}/%04d.png`], '[0]scale=880:-1:flags=lanczos', 'story.gif'); await c.close();
}
async function appClips() {
  const bank = await device(1080, 800); await join(bank, { name: 'Officer', role: 'bank', org: 'Test Bank', code: CODE });
  const user = await device(390, 800), a = await join(user, { district: 'Pune' }), bankId = a.banks.find(x => x.name === 'Test Bank').id;
  const loan = { id: 'readme-' + Date.now(), name: 'Meera', lender: 'Test Bank', grams: 9, karat: 22, due: 75000, bullet: true, business: false, start: '2026-05-04', end: '2027-04-30', bankId };
  const owe = async due => { const me = await (await user.request.get(BASE + 'api/me')).json(); await user.request.put(BASE + 'api/state', { data: { rev: me.rev, state: { ...me.state, loans: [{ ...loan, due }], active: loan.id } } }); };
  await owe(92000); // past the limit at today's price, so the warning is a real one
  const o = await bank.newPage(), p = await user.newPage(); await Promise.all([o.goto(BASE + '#/office'), p.goto(BASE + '#/app')]); await o.getByRole('button', { name: 'Warn Meera' }).waitFor(); await o.addStyleTag({ content: '#drop:focus-visible { outline: none; }' }); await p.waitForTimeout(2500);
  const d = dir('warn'); let i = 0;
  const shot = async (n = 1) => { while (n--) { await Promise.all([o.screenshot({ path: `${d}/o${no(i)}.png` }), p.screenshot({ path: `${d}/p${no(i)}.png` })]); i++; } };
  await shot(10); await shot(6);
  await o.getByRole('button', { name: 'Warn Meera' }).click(); await shot(20); await o.getByRole('button', { name: /^Send in/ }).click(); await o.mouse.move(4, 700); await shot(6);
  await p.getByText('Message from your bank').waitFor({ timeout: 15000 }); await shot(28);
  gif(['-framerate', '9', '-i', `${d}/o%04d.png`, '-framerate', '9', '-i', `${d}/p%04d.png`], '[0]pad=iw+24:ih:0:0:color=0x5d656f[l];[l][1]hstack,scale=960:-1:flags=lanczos', 'warning.gif');
  await p.getByRole('button', { name: 'I have seen this' }).click(); await owe(75000); await p.waitForTimeout(500);
  // Four languages on four phones, and the report on paper.
  const cookies = await user.cookies();
  await Promise.all(['dark', 'light'].map(async mode => {
    const pics = await Promise.all(['en', 'hi', 'mr', 'gu'].map(async l => { const c = await device(390, 780, mode, 2); await c.addCookies(cookies); const q = await c.newPage(); await q.goto(BASE); await q.evaluate(l => localStorage.setItem('taraju.lang', l), l); await q.goto(BASE + '?r#/app'); await q.locator('.state').waitFor(); await q.waitForTimeout(2000); const s = await q.screenshot(); await c.close(); return s; }));
    const q = await b.newPage({ viewport: { width: 1400, height: 700 } }); await q.setContent(`<body style="margin:0"><div style="display:flex;gap:24px;width:max-content">${pics.map(x => `<img width="320" style="border-radius:22px;border:1px solid #8b939d" src="data:image/png;base64,${x.toString('base64')}">`).join('')}</div>`); await q.waitForTimeout(300); await q.locator('div').screenshot({ path: `${OUT}/languages-${mode}.png`, omitBackground: true }); await q.close();
  }));
  const c = await device(1100, 900); await c.addCookies(cookies); const r = await c.newPage(); await r.goto(BASE + '#/app/report'); await r.locator('.report').waitFor(); await r.waitForTimeout(1500); const box = await r.locator('.report').boundingBox();
  await r.addStyleTag({ content: '.nav { display: none !important; }' }); const two = await r.locator('.rep-two').first().boundingBox(), top = (await r.locator('.report').boundingBox()).y;
  await r.screenshot({ path: `${OUT}/report.png`, fullPage: true, clip: { x: box.x, y: top, width: box.width, height: two.y + two.height + 28 - top } }); await c.close();
}
await Promise.all(Object.entries({ scale: scaleClip, story: storyClip, app: appClips }).filter(([k]) => !ONLY || k === ONLY).map(([, f]) => f())); await b.close(); console.log('done');
