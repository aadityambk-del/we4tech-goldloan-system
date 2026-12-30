// Accounts and saved loans. Node's own SQLite, no other packages. Mounted at /api by vite.config.ts.
import { createHash, randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';

const hash = promisify(scrypt), DAY = 864e5, MAX_BODY = 12e6, TRIES = 5, WAIT = 15 * 6e4;
const fail = (code, error) => Object.assign(new Error(error), { code, error });
const str = (v, n = 120) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const num = (v, max) => (Number.isFinite(v) && v >= 0 && v <= max ? v : 0);
const day = v => (/^\d{4}-\d\d-\d\d$/.test(v) ? v : '');
const id = v => (/^[\w-]{4,40}$/.test(v) ? v : null);
const photo = v => (typeof v === 'string' && v.length < 4e5 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? { photo: v } : {});
const list = (v, max, f) => (Array.isArray(v) ? v.slice(0, max).map(x => (x && id(x.id) ? f(x) : null)).filter(Boolean) : []);
const lang = v => (['en', 'hi', 'mr', 'gu'].includes(v) ? v : 'en');

export function createApp(dir) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(dir, 'taraju.db'));
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS setting (k TEXT PRIMARY KEY, v TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS org (id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, key TEXT NOT NULL UNIQUE);
    CREATE TABLE IF NOT EXISTS user (id TEXT PRIMARY KEY, phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL, role TEXT NOT NULL, org TEXT REFERENCES org(id), district TEXT NOT NULL DEFAULT '', salt TEXT NOT NULL, pin TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 0, until INTEGER NOT NULL DEFAULT 0, doc TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE IF NOT EXISTS session (token TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE, until INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS notice (id TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE, org TEXT NOT NULL, loan TEXT NOT NULL, name TEXT NOT NULL, at INTEGER NOT NULL, lang TEXT NOT NULL, text TEXT NOT NULL, seen INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS plan (id TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE, loan TEXT NOT NULL, name TEXT NOT NULL, monthly REAL NOT NULL, months INTEGER NOT NULL, agreed INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS complaint (id TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE, name TEXT NOT NULL, bank TEXT NOT NULL, rules TEXT NOT NULL, at INTEGER NOT NULL, asked INTEGER NOT NULL DEFAULT 0);`);
  const one = (q, ...a) => db.prepare(q).get(...a), all = (q, ...a) => db.prepare(q).all(...a), run = (q, ...a) => db.prepare(q).run(...a);
  const atomic = f => { db.exec('BEGIN IMMEDIATE'); try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };
  run('DELETE FROM session WHERE until < ?', Date.now());
  // Staff need this code to join, so a member of the public cannot open a bank account by accident or on purpose.
  let staff = one("SELECT v FROM setting WHERE k = 'staff'")?.v;
  if (!staff) { staff = Array.from({ length: 8 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[randomInt(31)]).join(''); run("INSERT INTO setting VALUES ('staff', ?)", staff); }
  writeFileSync(join(dir, 'staff-code.txt'), staff + '\n', { mode: 0o600 });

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
  const borrowers = () => all("SELECT id, name, district, doc FROM user WHERE role = 'user'").map(u => ({ ...u, doc: JSON.parse(u.doc) }));
  /** Loans whose owner chose to share them with this bank. */
  const shared = org => borrowers().flatMap(u => u.doc.loans.filter(l => l.bankId === org).map(l => ({ ...l, lang: u.doc.lang, owner: u.id })));

  function stateOf(u) {
    const blank = { loans: [], active: '', family: { name: '', phone: '' }, payments: [], items: [], notices: [], plans: [], complaints: [] };
    if (u.role === 'bank') {
      const loans = shared(u.org), mine = new Set(loans.map(l => l.id));
      return { ...blank, loans: loans.map(({ owner, ...l }) => l), notices: all('SELECT * FROM notice WHERE org = ? ORDER BY at', u.org).map(N), plans: all('SELECT * FROM plan').filter(p => mine.has(p.loan)).map(P) };
    }
    // Government sees complaints people chose to send, and loans with nobody's name on them.
    if (u.role === 'gov') return { ...blank, complaints: all('SELECT * FROM complaint ORDER BY at DESC').map(C), loans: borrowers().filter(b => b.district).flatMap(b => b.doc.loans.map(l => ({ grams: l.grams, karat: l.karat, due: l.due, bullet: l.bullet, business: l.business, start: l.start, end: '', id: '', name: '', lender: '', district: b.district }))) };
    return { ...blank, ...JSON.parse(u.doc), notices: all('SELECT * FROM notice WHERE user = ? ORDER BY at', u.id).map(N), plans: all('SELECT * FROM plan WHERE user = ?', u.id).map(P), complaints: all('SELECT * FROM complaint WHERE user = ? ORDER BY at DESC', u.id).map(C) };
  }
  const answer = u => {
    if (!u) return { user: null };
    const o = u.org ? one('SELECT * FROM org WHERE id = ?', u.org) : null, state = stateOf(u), banks = all("SELECT id, name FROM org WHERE kind = 'bank' ORDER BY name");
    return { user: { id: u.id, name: u.name, phone: u.phone, role: u.role, org: o?.name ?? '' }, state, banks, rev: u.rev, tag: digest(JSON.stringify([state, banks, u.rev])).slice(0, 16) };
  };

  /** Each side can change only its own part. Anything else in the request is ignored. */
  function save(u, body) {
    if (u.role === 'user' && body.rev !== u.rev) throw fail(409, 'stale');
    const s = body.state ?? {};
    atomic(() => {
      if (u.role === 'user') {
        const doc = clean(s), own = new Set(doc.loans.map(l => l.id)), taken = new Set(borrowers().filter(b => b.id !== u.id).flatMap(b => b.doc.loans.map(l => l.id)));
        if (doc.loans.some(l => taken.has(l.id)) || own.size !== doc.loans.length) throw fail(400, 'bad');
        run('UPDATE user SET doc = ?, rev = rev + 1 WHERE id = ?', JSON.stringify(doc), u.id);
        for (const p of list(s.plans, 200, x => x)) if (own.has(p.loanId) && num(p.monthly, 1e9) && num(p.months, 600)) run('INSERT OR IGNORE INTO plan (id, user, loan, name, monthly, months) VALUES (?, ?, ?, ?, ?, ?)', p.id, u.id, p.loanId, str(p.name, 60), p.monthly, Math.round(p.months));
        for (const c of list(s.complaints, 200, x => x)) if (Array.isArray(c.rules)) run('INSERT OR IGNORE INTO complaint (id, user, name, bank, rules, at) VALUES (?, ?, ?, ?, ?, ?)', c.id, u.id, str(c.name, 60), str(c.bank, 80), JSON.stringify(c.rules.filter(r => [1, 2, 3, 4].includes(r))), Date.now());
        for (const n of list(s.notices, 2000, x => x)) if (n.seen) run('UPDATE notice SET seen = 1 WHERE id = ? AND user = ?', n.id, u.id);
        for (const l of all('SELECT DISTINCT loan FROM plan WHERE user = ?', u.id)) if (!own.has(l.loan)) run('DELETE FROM plan WHERE user = ? AND loan = ?', u.id, l.loan);
      } else if (u.role === 'bank') {
        const loans = new Map(shared(u.org).map(l => [l.id, l]));
        for (const n of list(s.notices, 5000, x => x)) { const l = loans.get(n.loanId), text = str(n.text, 1000); if (l && text) run('INSERT OR IGNORE INTO notice (id, user, org, loan, name, at, lang, text) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', n.id, l.owner, u.org, l.id, l.name, Date.now(), l.lang, text); }
        for (const p of list(s.plans, 5000, x => x)) if (p.agreed && loans.has(p.loanId)) run('UPDATE plan SET agreed = 1 WHERE id = ? AND loan = ?', p.id, p.loanId);
      } else for (const c of list(s.complaints, 5000, x => x)) if (c.asked) run('UPDATE complaint SET asked = 1 WHERE id = ?', c.id);
    });
  }

  const cookieOf = req => /(?:^|;\s*)taraju=([\w-]{43})/.exec(req.headers.cookie ?? '')?.[1];
  const who = req => { const t = cookieOf(req); return t ? one('SELECT user.* FROM session JOIN user ON user.id = session.user WHERE session.token = ? AND session.until > ?', digest(t), Date.now()) : undefined; };
  const setCookie = (req, res, t, age) => res.setHeader('Set-Cookie', `taraju=${t}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${req.headers['x-forwarded-proto'] === 'https' || req.socket.encrypted ? '; Secure' : ''}`);
  const open = (req, res, u) => { const t = randomBytes(32).toString('base64url'); run('INSERT INTO session VALUES (?, ?, ?)', digest(t), u.id, Date.now() + 30 * DAY); setCookie(req, res, t, 30 * 86400); return answer(u); };
  const phoneOf = v => { const p = str(v, 20).replace(/\D/g, '').slice(-10); if (!/^[6-9]\d{9}$/.test(p)) throw fail(400, 'phone'); return p; };
  const pinOf = v => { if (typeof v !== 'string' || !/^\d{6}$/.test(v)) throw fail(400, 'pin'); return v; };
  // Slows down guessing of staff codes and mass sign-ups from one address.
  const seen = new Map(), recent = k => (seen.get(k) ?? []).filter(t => Date.now() - t < WAIT);
  const count = k => seen.set(k, [...recent(k), Date.now()]), limit = (k, max) => { if (recent(k).length >= max) throw fail(429, 'locked'); };
  /** Counts the try before checking it, so many guesses sent at once cannot slip past the limit. */
  const checkPin = async (u, pin) => {
    if (u.until > Date.now()) throw fail(429, 'locked');
    const n = u.tries + 1; run('UPDATE user SET tries = ?, until = ? WHERE id = ?', n >= TRIES ? 0 : n, n >= TRIES ? Date.now() + WAIT : 0, u.id);
    if (!same(await pinHash(pin, u.salt), u.pin)) throw fail(401, 'wrong');
    run('UPDATE user SET tries = 0, until = 0 WHERE id = ?', u.id);
  };

  const routes = {
    'GET /me': req => answer(who(req)),
    'POST /signup': async (req, res, b) => {
      const phone = phoneOf(b.phone), pin = pinOf(b.pin), name = str(b.name, 60), role = ['bank', 'gov'].includes(b.role) ? b.role : 'user', orgName = str(b.org, 80);
      if (!name) throw fail(400, 'name');
      if (role !== 'user') { const k = 'code' + req.socket.remoteAddress; limit(k, 10); if (!same(str(b.code, 20).toUpperCase().padEnd(20), staff.padEnd(20))) { count(k); throw fail(403, 'code'); } if (!orgName) throw fail(400, 'org'); }
      if (one('SELECT 1 FROM user WHERE phone = ?', phone)) throw fail(409, 'taken');
      const from = 'signup' + req.socket.remoteAddress; limit(from, 60); count(from);
      const salt = randomBytes(16).toString('hex'), h = await pinHash(pin, salt), uid = randomUUID();
      try {
        atomic(() => {
          let org = null;
          if (role !== 'user') { const key = role + ':' + orgName.toLowerCase().replace(/\s+/g, ' '); org = one('SELECT id FROM org WHERE key = ?', key)?.id; if (!org) { org = randomUUID(); run('INSERT INTO org VALUES (?, ?, ?, ?)', org, orgName, role, key); } }
          run('INSERT INTO user (id, phone, name, role, org, district, salt, pin, doc) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', uid, phone, name, role, org, str(b.district, 40), salt, h, JSON.stringify(clean({ lang: b.lang })));
        });
      } catch (e) { if (/UNIQUE/.test(e.message)) throw fail(409, 'taken'); throw e; }
      return open(req, res, one('SELECT * FROM user WHERE id = ?', uid));
    },
    'POST /signin': async (req, res, b) => {
      const phone = phoneOf(b.phone), pin = pinOf(b.pin), u = one('SELECT * FROM user WHERE phone = ?', phone);
      if (!u) { await pinHash(pin, 'none'); throw fail(401, 'wrong'); }
      await checkPin(u, pin); return open(req, res, one('SELECT * FROM user WHERE id = ?', u.id));
    },
    'POST /signout': (req, res) => { const t = cookieOf(req); if (t) run('DELETE FROM session WHERE token = ?', digest(t)); setCookie(req, res, '', 0); return { user: null }; },
    'PUT /state': (req, res, b) => { const u = who(req); if (!u) throw fail(401, 'out'); save(u, b); return answer(who(req)); },
    'POST /delete': async (req, res, b) => { const u = who(req); if (!u) throw fail(401, 'out'); await checkPin(u, pinOf(b.pin)); run('DELETE FROM user WHERE id = ?', u.id); setCookie(req, res, '', 0); return { user: null }; },
  };
  const read = async req => {
    const parts = []; let size = 0; for await (const c of req) { size += c.length; if (size > MAX_BODY) throw fail(413, 'big'); parts.push(c); }
    try { const v = JSON.parse(Buffer.concat(parts).toString() || '{}'); if (v && typeof v === 'object') return v; } catch { /* below */ } throw fail(400, 'bad');
  };
  async function handle(req, res) {
    const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Content-Type-Options', 'nosniff'); res.end(JSON.stringify(body)); };
    try {
      const f = routes[`${req.method} ${req.url.split('?')[0]}`]; if (!f) throw fail(404, 'none');
      let b;
      if (req.method !== 'GET') {
        // Another website must not be able to act for someone who is signed in here.
        const from = req.headers.origin; if (from && (() => { try { return new URL(from).host; } catch { return ''; } })() !== req.headers.host) throw fail(403, 'origin');
        if (!/^application\/json/.test(req.headers['content-type'] ?? '')) throw fail(415, 'type');
        b = await read(req);
      }
      send(200, await f(req, res, b));
    } catch (e) { if (!e.error) console.error('[taraju]', e); const u = e.code === 409 && e.error === 'stale' ? answer(who(req)) : {}; send(e.error ? e.code : 500, { ...u, error: e.error ?? 'server' }); }
  }
  return { handle, db, setPin: async (phone, pin) => { const salt = randomBytes(16).toString('hex'), r = run('UPDATE user SET salt = ?, pin = ?, tries = 0, until = 0 WHERE phone = ?', salt, await pinHash(pinOf(pin), salt), phoneOf(phone)); run('DELETE FROM session WHERE user = (SELECT id FROM user WHERE phone = ?)', phoneOf(phone)); return r.changes > 0; } };
}
