// node tools/shot.mjs <out> <hash> <w>x<h> <mode> <lang> <y1,y2,...|full>
import { chromium } from 'playwright-core';
const [out, hash = '', size = '1280x800', mode = 'light', lang = 'en', ys = '0'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width, height }, hasTouch: width < 700 });
p.on('console', m => m.type() === 'error' && console.log('ERR', m.text().slice(0, 300))); p.on('pageerror', e => console.log('PAGEERR', e.message));
await p.addInitScript(([m, l]) => { localStorage.setItem('taraju.look', m); localStorage.setItem('taraju.lang', l); localStorage.setItem('taraju.picked', '1'); }, [mode, lang]);
await p.goto('http://localhost:5180/#/' + hash); await p.waitForTimeout(1800);
const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) console.log('OVERFLOW', over);
if (ys === 'full') await p.screenshot({ path: `${out}.png`, fullPage: true });
else for (const y of ys.split(',')) { await p.evaluate(v => scrollTo(0, v * innerHeight), +y); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}-${y}.png` }); }
await b.close();
