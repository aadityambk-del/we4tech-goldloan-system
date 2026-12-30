// Accounts and saved loans, in SQLite. A file on this computer, or a Turso database online.
// Mounted at /api by vite.config.ts here, and by api/index.mjs on Vercel.
import { createHash, randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { createClient } from '@libsql/client';

const hash = promisify(scrypt), DAY = 864e5, MAX_BODY = 4e6, TRIES = 5, WAIT = 15 * 6e4;
const fail = (code, error) => Object.assign(new Error(error), { code, error });
const str = (v, n = 120) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const num = (v, max) => (Number.isFinite(v) && v >= 0 && v <= max ? v : 0);
const day = v => (/^\d{4}-\d\d-\d\d$/.test(v) ? v : '');
const id = v => (/^[\w-]{4,40}$/.test(v) ? v : null);
const photo = v => (typeof v === 'string' && v.length < 4e5 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? { photo: v } : {});
const list = (v, max, f) => (Array.isArray(v) ? v.slice(0, max).map(x => (x && id(x.id) ? f(x) : null)).filter(Boolean) : []);
const lang = v => (['en', 'hi', 'mr', 'gu'].includes(v) ? v : 'en');

/** `dir` keeps everything in a folder. `url` and `token` point at an online database, with the staff code given by whoever runs it. */
export function createApp({ dir, url, token, staff: given, behindProxy = false }) {
  if (!dir && (!url || !given)) throw new Error('An online database needs TURSO_DATABASE_URL and TARAJU_STAFF_CODE.');
  if (dir) mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = createClient(dir ? { url: pathToFileURL(join(dir, 'taraju.db')).href } : { url, authToken: token, intMode: 'number' });
  const q = (sql, ...args) => db.execute({ sql, args }), all = async (sql, ...a) => (await q(sql, ...a)).rows, one = async (sql, ...a) => (await all(sql, ...a))[0], run = async (sql, ...a) => (await q(sql, ...a)).rowsAffected;
  let staff = given, begun;
  const begin = () => (begun ??= (async () => {
    await db.batch([
      'CREATE TABLE IF NOT EXISTS setting (k TEXT PRIMARY KEY, v TEXT NOT NULL)',
      'CREATE TABLE IF NOT EXISTS org (id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, key TEXT NOT NULL UNIQUE)',
      "CREATE TABLE IF NOT EXISTS user (id TEXT PRIMARY KEY, phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL, role TEXT NOT NULL, org TEXT REFERENCES org(id), district TEXT NOT NULL DEFAULT '', salt TEXT NOT NULL, pin TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 0, until INTEGER NOT NULL DEFAULT 0, doc TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1)",
      'CREATE TABLE IF NOT EXISTS session (token TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE, until INTEGER NOT NULL)',
      'CREATE TABLE IF NOT EXISTS notice (id TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE, org TEXT NOT NULL, loan TEXT NOT NULL, name TEXT NOT NULL, at INTEGER NOT NULL, lang TEXT NOT NULL, text TEXT NOT NULL, seen INTEGER NOT NULL DEFAULT 0)',
      'CREATE TABLE IF NOT EXISTS plan (id TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE, loan TEXT NOT NULL, name TEXT NOT NULL, monthly REAL NOT NULL, months INTEGER NOT NULL, agreed INTEGER NOT NULL DEFAULT 0)',
      'CREATE TABLE IF NOT EXISTS complaint (id TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE, name TEXT NOT NULL, bank TEXT NOT NULL, rules TEXT NOT NULL, at INTEGER NOT NULL, asked INTEGER NOT NULL DEFAULT 0)',
      'CREATE TABLE IF NOT EXISTS attempt (id TEXT PRIMARY KEY, k TEXT NOT NULL, at INTEGER NOT NULL)',
      { sql: 'DELETE FROM session WHERE until < ?', args: [Date.now()] }, { sql: 'DELETE FROM attempt WHERE at < ?', args: [Date.now() - WAIT] },
    ], 'write');
    // Staff need this code to join, so a member of the public cannot open a bank account by accident or on purpose.
    if (!staff) {
      await run("INSERT OR IGNORE INTO setting VALUES ('staff', ?)", Array.from({ length: 8 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[randomInt(31)]).join(''));
      staff = (await one("SELECT v FROM setting WHERE k = 'staff'")).v;
    }
    if (dir) writeFileSync(join(dir, 'staff-code.txt'), staff + '\n', { mode: 0o600 });
  })().catch(e => { begun = undefined; throw e; }));

  const pinHash = async (pin, salt) => (await hash(pin, salt, 32)).toString('hex');
  const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
  const digest = t => createHash('sha256').update(t).digest('hex');

  const loanOf = l => ({ id: id(l.id), name: str(l.name, 60), lender: str(l.lender, 80), grams: num(l.grams, 1e5), karat: [18, 20, 22, 24].includes(l.karat) ? l.karat : 22, due: num(l.due, 1e10), bullet: !!l.bullet, business: !!l.business, start: day(l.start), end: day(l.end), ...(id(l.bankId) ? { bankId: l.bankId } : {}) });
  const clean = d => ({
    lang: lang(d.lang), active: id(d.active) ?? '', family: { name: str(d.family?.name, 60), phone: str(d.family?.phone, 20) }, loans: list(d.loans, 60, loanOf),
    payments: list(d.payments, 600, p => ({ id: p.id, loanId: str(p.loanId, 40), date: day(p.date), amount: num(p.amount, 1e10), ...photo(p.photo) })),
    items: list(d.items, 600, i => ({ id: i.id, loanId: str(i.loanId, 40), name: str(i.name, 80), grams: num(i.grams, 1e5), ...photo(i.photo) })),
  });
  const N = n => ({ id: n.id, loanId: n.loan, name: n.name, at: n.at, lang: n.lang, text: n.text, seen: !!n.seen }), P = p => ({ id: p.id, loanId: p.loan, name: p.name, monthly: p.monthly, months: p.months, agreed: !!p.agreed });
  const C = c => ({ id: c.id, name: c.name, bank: c.bank, rules: JSON.parse(c.rules), at: c.at, asked: !!c.asked });
  const LOANS = "FROM user u, json_each(u.doc, '$.loans') l WHERE u.role = 'user'";
  /** Loans whose owner chose to share them with this bank. */
  const shared = async org => (await all(`SELECT u.id owner, json_extract(u.doc, '$.lang') lang, l.value loan ${LOANS} AND json_extract(l.value, '$.bankId') = ?`, org)).map(r => ({ ...JSON.parse(r.loan), lang: r.lang, owner: r.owner }));

  async function stateOf(u) {
    const blank = { loans: [], active: '', family: { name: '', phone: '' }, payments: [], items: [], notices: [], plans: [], complaints: [] };
    if (u.role === 'bank') {
      const [loans, notices, plans] = await Promise.all([shared(u.org), all('SELECT * FROM notice WHERE org = ? ORDER BY at', u.org), all(`SELECT * FROM plan WHERE loan IN (SELECT json_extract(l.value, '$.id') ${LOANS} AND json_extract(l.value, '$.bankId') = ?)`, u.org)]);
      return { ...blank, loans: loans.map(({ owner, ...l }) => l), notices: notices.map(N), plans: plans.map(P) };
    }
    // Government sees complaints people chose to send, and loans with nobody's name on them.
    if (u.role === 'gov') {
      const [complaints, loans] = await Promise.all([all('SELECT * FROM complaint ORDER BY at DESC'), all(`SELECT u.district, l.value loan ${LOANS} AND u.district <> ''`)]);
      return { ...blank, complaints: complaints.map(C), loans: loans.map(r => { const l = JSON.parse(r.loan); return { grams: l.grams, karat: l.karat, due: l.due, bullet: l.bullet, business: l.business, start: l.start, end: '', id: '', name: '', lender: '', district: r.district }; }) };
    }
    const [notices, plans, complaints] = await Promise.all([all('SELECT * FROM notice WHERE user = ? ORDER BY at', u.id), all('SELECT * FROM plan WHERE user = ?', u.id), all('SELECT * FROM complaint WHERE user = ? ORDER BY at DESC', u.id)]);
    return { ...blank, ...JSON.parse(u.doc), notices: notices.map(N), plans: plans.map(P), complaints: complaints.map(C) };
  }
  const answer = async u => {
    if (!u) return { user: null };
    const [state, orgs] = await Promise.all([stateOf(u), all('SELECT id, name, kind FROM org ORDER BY name')]), banks = orgs.filter(o => o.kind === 'bank').map(({ id, name }) => ({ id, name }));
    return { user: { id: u.id, name: u.name, phone: u.phone, role: u.role, org: orgs.find(o => o.id === u.org)?.name ?? '' }, state, banks, rev: u.rev, tag: digest(JSON.stringify([state, banks, u.rev])).slice(0, 16) };
  };

  /** Each side can change only its own part. Anything else in the request is ignored. */
  async function save(u, body) {
    const s = body.state ?? {}, todo = [], add = (sql, ...args) => todo.push({ sql, args });
    if (u.role === 'user') {
      if (body.rev !== u.rev) throw fail(409, 'stale');
      const doc = clean(s), own = new Set(doc.loans.map(l => l.id));
      if (own.size !== doc.loans.length || (own.size && await one(`SELECT 1 x ${LOANS} AND u.id <> ? AND json_extract(l.value, '$.id') IN (${[...own].map(() => '?')})`, u.id, ...own))) throw fail(400, 'bad');
      // Only one of two saves made at the same moment can match the revision.
      if (!(await run('UPDATE user SET doc = ?, rev = rev + 1 WHERE id = ? AND rev = ?', JSON.stringify(doc), u.id, u.rev))) throw fail(409, 'stale');
      for (const p of list(s.plans, 200, x => x)) if (own.has(p.loanId) && num(p.monthly, 1e9) && num(p.months, 600)) add('INSERT OR IGNORE INTO plan (id, user, loan, name, monthly, months) VALUES (?, ?, ?, ?, ?, ?)', p.id, u.id, p.loanId, str(p.name, 60), p.monthly, Math.round(p.months));
      for (const c of list(s.complaints, 200, x => x)) if (Array.isArray(c.rules)) add('INSERT OR IGNORE INTO complaint (id, user, name, bank, rules, at) VALUES (?, ?, ?, ?, ?, ?)', c.id, u.id, str(c.name, 60), str(c.bank, 80), JSON.stringify(c.rules.filter(r => [1, 2, 3, 4].includes(r))), Date.now());
      for (const n of list(s.notices, 2000, x => x)) if (n.seen) add('UPDATE notice SET seen = 1 WHERE id = ? AND user = ? AND seen = 0', n.id, u.id);
      add(`DELETE FROM plan WHERE user = ? AND loan NOT IN (SELECT json_extract(l.value, '$.id') ${LOANS} AND u.id = ?)`, u.id, u.id);
    } else if (u.role === 'bank') {
      const loans = new Map((await shared(u.org)).map(l => [l.id, l])), known = new Set((await all('SELECT id FROM notice WHERE org = ?', u.org)).map(n => n.id));
      for (const n of list(s.notices, 5000, x => x)) { const l = loans.get(n.loanId), text = str(n.text, 1000); if (l && text && !known.has(n.id)) add('INSERT OR IGNORE INTO notice (id, user, org, loan, name, at, lang, text) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', n.id, l.owner, u.org, l.id, l.name, Date.now(), l.lang, text); }
      for (const p of list(s.plans, 5000, x => x)) if (p.agreed && loans.has(p.loanId)) add('UPDATE plan SET agreed = 1 WHERE id = ? AND loan = ? AND agreed = 0', p.id, p.loanId);
    } else for (const c of list(s.complaints, 5000, x => x)) if (c.asked) add('UPDATE complaint SET asked = 1 WHERE id = ? AND asked = 0', c.id);
    if (todo.length) await db.batch(todo, 'write');
  }

  const cookieOf = req => /(?:^|;\s*)taraju=([\w-]{43})/.exec(req.headers.cookie ?? '')?.[1];
  const who = async req => { const t = cookieOf(req); return t ? one('SELECT user.* FROM session JOIN user ON user.id = session.user WHERE session.token = ? AND session.until > ?', digest(t), Date.now()) : undefined; };
  const setCookie = (req, res, t, age) => res.setHeader('Set-Cookie', `taraju=${t}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${req.headers['x-forwarded-proto'] === 'https' || req.socket.encrypted ? '; Secure' : ''}`);
  const open = async (req, res, u) => { const t = randomBytes(32).toString('base64url'); await run('INSERT INTO session VALUES (?, ?, ?)', digest(t), u.id, Date.now() + 30 * DAY); setCookie(req, res, t, 30 * 86400); return answer(u); };
  const phoneOf = v => { const p = str(v, 20).replace(/\D/g, '').slice(-10); if (!/^[6-9]\d{9}$/.test(p)) throw fail(400, 'phone'); return p; };
  const pinOf = v => { if (typeof v !== 'string' || !/^\d{6}$/.test(v)) throw fail(400, 'pin'); return v; };
  // Slows down guessing of staff codes and mass sign-ups from one address. Kept in the database, since an online server may be many short-lived ones.
  const address = req => (behindProxy ? String(req.headers['x-real-ip'] ?? '') : '') || req.socket.remoteAddress;
  const attempt = async (req, what, max) => {
    const id = randomUUID(), k = digest(what + address(req)); await run('INSERT INTO attempt VALUES (?, ?, ?)', id, k, Date.now());
    if ((await one('SELECT count(*) n FROM attempt WHERE k = ? AND at > ?', k, Date.now() - WAIT)).n > max) throw fail(429, 'locked');
    return () => run('DELETE FROM attempt WHERE id = ?', id);
  };
  /** Counts the try before checking it, so many guesses sent at once cannot slip past the limit. */
  const checkPin = async (u, pin) => {
    const now = Date.now(), last = `tries + 1 >= ${TRIES}`;
    if (!(await run(`UPDATE user SET tries = CASE WHEN ${last} THEN 0 ELSE tries + 1 END, until = CASE WHEN ${last} THEN ? ELSE 0 END WHERE id = ? AND until <= ?`, now + WAIT, u.id, now))) throw fail(429, 'locked');
    if (!same(await pinHash(pin, u.salt), u.pin)) throw fail(401, 'wrong');
    await run('UPDATE user SET tries = 0, until = 0 WHERE id = ?', u.id);
  };

  // Spelled out, because an online connection does not promise to follow the tables' own delete rules.
  const erase = id => db.batch([...['session', 'notice', 'plan', 'complaint'].map(t => ({ sql: `DELETE FROM ${t} WHERE user = ?`, args: [id] })), { sql: 'DELETE FROM user WHERE id = ?', args: [id] }], 'write');
  const routes = {
    'GET /me': async req => answer(await who(req)),
    'POST /signup': async (req, res, b) => {
      const phone = phoneOf(b.phone), pin = pinOf(b.pin), name = str(b.name, 60), role = ['bank', 'gov'].includes(b.role) ? b.role : 'user', orgName = str(b.org, 80);
      if (!name) throw fail(400, 'name');
      if (role !== 'user') { const forget = await attempt(req, 'code', 10); if (!same(str(b.code, 20).toUpperCase().padEnd(20), staff.padEnd(20))) throw fail(403, 'code'); await forget(); if (!orgName) throw fail(400, 'org'); }
      if (await one('SELECT 1 x FROM user WHERE phone = ?', phone)) throw fail(409, 'taken');
      await attempt(req, 'signup', 60);
      const salt = randomBytes(16).toString('hex'), h = await pinHash(pin, salt), uid = randomUUID(), key = role + ':' + orgName.toLowerCase().replace(/\s+/g, ' ');
      try {
        await db.batch([
          ...(role === 'user' ? [] : [{ sql: 'INSERT OR IGNORE INTO org VALUES (?, ?, ?, ?)', args: [randomUUID(), orgName, role, key] }]),
          { sql: 'INSERT INTO user (id, phone, name, role, org, district, salt, pin, doc) VALUES (?, ?, ?, ?, (SELECT id FROM org WHERE key = ?), ?, ?, ?, ?)', args: [uid, phone, name, role, key, str(b.district, 40), salt, h, JSON.stringify(clean({ lang: b.lang }))] },
        ], 'write');
      } catch (e) { if (/UNIQUE/.test(e.message)) throw fail(409, 'taken'); throw e; }
      return open(req, res, await one('SELECT * FROM user WHERE id = ?', uid));
    },
    'POST /signin': async (req, res, b) => {
      const phone = phoneOf(b.phone), pin = pinOf(b.pin), u = await one('SELECT * FROM user WHERE phone = ?', phone);
      if (!u) { await pinHash(pin, 'none'); throw fail(401, 'wrong'); }
      await checkPin(u, pin); return open(req, res, await one('SELECT * FROM user WHERE id = ?', u.id));
    },
    'POST /signout': async (req, res) => { const t = cookieOf(req); if (t) await run('DELETE FROM session WHERE token = ?', digest(t)); setCookie(req, res, '', 0); return { user: null }; },
    'PUT /state': async (req, res, b) => { const u = await who(req); if (!u) throw fail(401, 'out'); await save(u, b); return answer(await who(req)); },
    'POST /delete': async (req, res, b) => { const u = await who(req); if (!u) throw fail(401, 'out'); await checkPin(u, pinOf(b.pin)); await erase(u.id); setCookie(req, res, '', 0); return { user: null }; },
  };
  const read = async req => {
    const parts = []; let size = 0; for await (const c of req) { size += c.length; if (size > MAX_BODY) throw fail(413, 'big'); parts.push(c); }
    try { const v = JSON.parse(Buffer.concat(parts).toString() || '{}'); if (v && typeof v === 'object') return v; } catch { /* below */ } throw fail(400, 'bad');
  };
  async function handle(req, res) {
    const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Content-Type-Options', 'nosniff'); res.end(JSON.stringify(body)); };
    try {
      const f = routes[`${req.method} ${req.url.split('?')[0].replace(/^\/api(?=\/)/, '')}`]; if (!f) throw fail(404, 'none');
      await begin();
      let b;
      if (req.method !== 'GET') {
        // Another website must not be able to act for someone who is signed in here.
        const from = req.headers.origin; if (from && (() => { try { return new URL(from).host; } catch { return ''; } })() !== req.headers.host) throw fail(403, 'origin');
        if (!/^application\/json/.test(req.headers['content-type'] ?? '')) throw fail(415, 'type');
        b = await read(req);
      }
      send(200, await f(req, res, b));
    } catch (e) { if (!e.error) console.error('[taraju]', e); const u = e.code === 409 && e.error === 'stale' ? await answer(await who(req)) : {}; send(e.error ? e.code : 500, { ...u, error: e.error ?? 'server' }); }
  }
  const setPin = async (phone, pin) => {
    const salt = randomBytes(16).toString('hex'), h = await pinHash(pinOf(pin), salt), p = phoneOf(phone); await begin();
    await run('DELETE FROM session WHERE user = (SELECT id FROM user WHERE phone = ?)', p); return (await run('UPDATE user SET salt = ?, pin = ?, tries = 0, until = 0 WHERE phone = ?', salt, h, p)) > 0;
  };
  return { handle, db, begin, setPin };
}
