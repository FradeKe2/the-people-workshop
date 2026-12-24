// ───────────────────────────────────────────────────────────────────────────
// The People Workshop — anonymous reviews server (Cloudflare Worker + D1)
//
// What it keeps for each review: locomotive, optional name, rating, text, date,
// number of reports. For visits: one counter per page and per day.
// Nothing else: no IP address, no cookie, no account, no browser details.
// Admin page: /admin (needs the ADMIN_TOKEN secret).
//
// Settings (Worker → Settings → Variables and Secrets):
//   ADMIN_TOKEN      secret, required for /admin (at least 24 characters)
//   ALLOWED_ORIGINS  optional, default https://fradeke2.github.io
//   LOCOS            optional, comma-separated locomotive ids accepted
// Binding (Worker → Settings → Bindings): D1 database named DB.
// ───────────────────────────────────────────────────────────────────────────

const DEFAULT_ORIGINS = 'https://fradeke2.github.io';
const DEFAULT_LOCOS = 'p38-0001,np-z-6,np-z-8,prr-q1';
const LIMITS = {
  bodyBytes: 4096, nameMax: 32, textMin: 10, textMax: 1000, minFillMs: 4000,
  perTenMinutes: 30,      // new reviews accepted on the whole site in 10 minutes
  perLocoPerHour: 20,     // new reviews per locomotive in one hour
  reportsToHide: 3,       // reports before a review is hidden until you look at it
};

const check = makeFilter(LISTS);

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS reviews (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     loco TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', rating INTEGER NOT NULL,
     body TEXT NOT NULL, created INTEGER NOT NULL,
     reports INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'visible', kept INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS reviews_loco ON reviews (loco, status, id)`,
  `CREATE INDEX IF NOT EXISTS reviews_created ON reviews (created)`,
  `CREATE TABLE IF NOT EXISTS words (word TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('block','allow')))`,
  `CREATE TABLE IF NOT EXISTS views (page TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (page, day))`,
];
let schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  schemaReady = true;
}

let custom = { at: 0, block: [], allow: [] };
async function customWords(db, fresh = false) {
  if (!fresh && Date.now() - custom.at < 60_000) return custom;
  const { results } = await db.prepare('SELECT word, kind FROM words').all();
  custom = { at: Date.now(), block: results.filter(r => r.kind === 'block').map(r => r.word), allow: results.filter(r => r.kind === 'allow').map(r => r.word) };
  return custom;
}

const SECURITY = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'", 'Permissions-Policy': 'interest-cohort=()',
};
const ADMIN_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'";

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(',').map(s => s.trim()).filter(Boolean);
  if (!allowed.includes(origin)) return { Vary: 'Origin' };
  return { 'Access-Control-Allow-Origin': origin, Vary: 'Origin', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
}
const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...SECURITY, ...extra } });
const day = ms => new Date(ms).toISOString().slice(0, 10);
const locoList = env => (env.LOCOS || DEFAULT_LOCOS).split(',').map(s => s.trim()).filter(Boolean);

/** Removes control and invisible characters, trims, keeps at most 2 blank lines in a row. */
function clean(s, oneLine) {
  s = String(s ?? '').normalize('NFC').replace(/\r\n?/g, '\n');
  s = s.replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '');
  if (oneLine) s = s.replace(/\s+/g, ' ');
  return s.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

async function readJson(request) {
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return null;
  const text = await request.text();
  if (new TextEncoder().encode(text).length > LIMITS.bodyBytes) return null;
  try { const v = JSON.parse(text); return v && typeof v === 'object' ? v : null; } catch { return null; }
}

/** Rate limiting only if a Rate Limiting binding was added (optional). Nothing is stored. */
async function limited(binding, request, what) {
  if (!binding || typeof binding.limit !== 'function') return false;
  const { success } = await binding.limit({ key: what + ':' + (request.headers.get('CF-Connecting-IP') || '') });
  return !success;
}

/* ───────── Public API ───────── */

async function listReviews(url, env) {
  const loco = url.searchParams.get('loco') || '';
  if (!locoList(env).includes(loco)) return json({ error: 'loco' }, 404);
  const { results } = await env.DB.prepare(
    `SELECT id, name, rating, body, created FROM reviews WHERE loco = ? AND status = 'visible' ORDER BY id DESC LIMIT 200`).bind(loco).all();
  const stats = await env.DB.prepare(`SELECT COUNT(*) AS n, AVG(rating) AS avg FROM reviews WHERE loco = ? AND status = 'visible'`).bind(loco).first();
  return json({
    count: stats.n, average: stats.n ? Math.round(stats.avg * 10) / 10 : null,
    reviews: results.map(r => ({ id: r.id, name: r.name, rating: r.rating, text: r.body, date: day(r.created) })),
  });
}

async function postReview(request, env) {
  if (!corsHeaders(request, env)['Access-Control-Allow-Origin']) return json({ error: 'origin' }, 403);
  if (await limited(env.POST_LIMIT, request, 'post')) return json({ error: 'slow' }, 429);
  const b = await readJson(request);
  if (!b) return json({ error: 'invalid' }, 400);
  // Honeypot field filled in, or a form sent in under 4 seconds: a bot. Pretend it worked.
  if (b.website || !(Number(b.elapsed) >= LIMITS.minFillMs)) return json({ ok: true, pending: true });

  const loco = String(b.loco || '');
  const rating = Number(b.rating);
  const name = clean(b.name, true);
  const text = clean(b.text, false);
  if (!locoList(env).includes(loco)) return json({ error: 'loco' }, 404);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return json({ error: 'rating' }, 400);
  if ([...name].length > LIMITS.nameMax) return json({ error: 'name' }, 400);
  if ([...text].length < LIMITS.textMin || [...text].length > LIMITS.textMax) return json({ error: 'length' }, 400);

  const words = await customWords(env.DB);
  const why = check(name, words) || check(text, words);
  if (why) return json({ error: why === 'word' ? 'words' : why }, 422);

  const now = Date.now();
  const busy = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM reviews WHERE created > ?) AS site, (SELECT COUNT(*) FROM reviews WHERE loco = ? AND created > ?) AS loco,
            (SELECT COUNT(*) FROM reviews WHERE loco = ? AND body = ? AND created > ?) AS same`)
    .bind(now - 600_000, loco, now - 3_600_000, loco, text, now - 86_400_000).first();
  if (busy.same) return json({ error: 'duplicate' }, 409);
  if (busy.site >= LIMITS.perTenMinutes || busy.loco >= LIMITS.perLocoPerHour) return json({ error: 'busy' }, 429);

  const row = await env.DB.prepare(`INSERT INTO reviews (loco, name, rating, body, created) VALUES (?, ?, ?, ?, ?) RETURNING id`)
    .bind(loco, name, rating, text, now).first();
  return json({ ok: true, review: { id: row.id, name, rating, text, date: day(now) } }, 201);
}

async function reportReview(request, env, id) {
  if (!corsHeaders(request, env)['Access-Control-Allow-Origin']) return json({ error: 'origin' }, 403);
  if (await limited(env.REPORT_LIMIT, request, 'report')) return json({ error: 'slow' }, 429);
  await env.DB.prepare(
    `UPDATE reviews SET reports = reports + 1,
       status = CASE WHEN kept = 0 AND status = 'visible' AND reports + 1 >= ? THEN 'hidden' ELSE status END
     WHERE id = ?`).bind(LIMITS.reportsToHide, id).run();
  return json({ ok: true });
}

/* ───────── Visit counter ─────────
   One number per page and per day. Nothing about the visitor is read or kept. */

const PAGES = ['home', 'depot', 'contact'];
async function countView(request, env) {
  if (!corsHeaders(request, env)['Access-Control-Allow-Origin']) return json({ error: 'origin' }, 403);
  if (await limited(env.VIEW_LIMIT, request, 'view')) return json({ ok: true });
  const b = await readJson(request);
  const page = String((b && b.page) || '');
  const ok = PAGES.includes(page) || (page.startsWith('loco-') && locoList(env).includes(page.slice(5)));
  if (!ok) return json({ error: 'page' }, 404);
  await env.DB.prepare(`INSERT INTO views (page, day, n) VALUES (?, ?, 1) ON CONFLICT (page, day) DO UPDATE SET n = n + 1`).bind(page, day(Date.now())).run();
  const row = await env.DB.prepare('SELECT SUM(n) AS total FROM views WHERE page = ?').bind(page).first();
  return json({ ok: true, views: row.total || 0 });
}

/* ───────── Admin ───────── */

async function sameSecret(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let diff = 0; for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}
async function isAdmin(request, env) {
  const token = env.ADMIN_TOKEN || '';
  if (token.length < 24) return false;
  const given = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  return given.length > 0 && await sameSecret(given, token);
}

async function admin(request, env, url) {
  if (await limited(env.ADMIN_LIMIT, request, 'admin')) return json({ error: 'slow' }, 429);
  if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) return json({ error: 'origin' }, 403);
  if (!(await isAdmin(request, env))) return json({ error: (env.ADMIN_TOKEN || '').length < 24 ? 'no-token-set' : 'auth' }, 401);
  const db = env.DB, path = url.pathname.replace(/^\/api\/admin/, '');

  if (request.method === 'GET' && path === '/reviews') {
    const view = url.searchParams.get('view');
    const where = view === 'flagged' ? `WHERE status = 'hidden' OR (reports > 0 AND kept = 0)` : '';
    const { results } = await db.prepare(`SELECT id, loco, name, rating, body, created, reports, status, kept FROM reviews ${where} ORDER BY id DESC LIMIT 500`).all();
    const counts = await db.prepare(`SELECT COUNT(*) AS total, SUM(status = 'hidden') AS hidden, SUM(reports > 0 AND kept = 0) AS reported FROM reviews`).first();
    return json({ counts, reviews: results.map(r => ({ ...r, date: day(r.created) })) });
  }
  let m;
  if (request.method === 'POST' && (m = path.match(/^\/reviews\/(\d+)\/(delete|keep|hide)$/))) {
    const id = Number(m[1]);
    if (m[2] === 'delete') await db.prepare('DELETE FROM reviews WHERE id = ?').bind(id).run();
    if (m[2] === 'keep') await db.prepare(`UPDATE reviews SET status = 'visible', reports = 0, kept = 1 WHERE id = ?`).bind(id).run();
    if (m[2] === 'hide') await db.prepare(`UPDATE reviews SET status = 'hidden' WHERE id = ?`).bind(id).run();
    return json({ ok: true });
  }
  if (request.method === 'GET' && path === '/views') {
    const today = day(Date.now()), week = day(Date.now() - 6 * 86_400_000), month = day(Date.now() - 29 * 86_400_000);
    const { results: pages } = await db.prepare(
      `SELECT page, SUM(n) AS total, SUM(CASE WHEN day >= ? THEN n ELSE 0 END) AS week, SUM(CASE WHEN day = ? THEN n ELSE 0 END) AS today
       FROM views GROUP BY page ORDER BY total DESC`).bind(week, today).all();
    const { results: days } = await db.prepare(`SELECT day, SUM(n) AS n FROM views WHERE day >= ? GROUP BY day ORDER BY day DESC`).bind(month).all();
    return json({ pages, days });
  }
  if (request.method === 'GET' && path === '/words') {
    const { results } = await db.prepare('SELECT word, kind FROM words ORDER BY kind, word').all();
    return json({ words: results });
  }
  if (request.method === 'POST' && path === '/words') {
    const b = await readJson(request); if (!b) return json({ error: 'invalid' }, 400);
    const word = foldEntry(clean(b.word, true));
    if (!word || [...word].length > 60) return json({ error: 'invalid' }, 400);
    if (b.remove) await db.prepare('DELETE FROM words WHERE word = ?').bind(word).run();
    else if (b.kind === 'block' || b.kind === 'allow') await db.prepare('INSERT OR REPLACE INTO words (word, kind) VALUES (?, ?)').bind(word, b.kind).run();
    else return json({ error: 'invalid' }, 400);
    await customWords(db, true);
    return json({ ok: true, word });
  }
  if (request.method === 'POST' && path === '/test') {
    const b = await readJson(request); if (!b) return json({ error: 'invalid' }, 400);
    return json({ result: check(clean(b.text, false), await customWords(db, true)) || 'ok' });
  }
  return json({ error: 'not-found' }, 404);
}

/* ───────── Router ───────── */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);
    try {
      if (url.pathname === '/admin' || url.pathname === '/admin/') return new Response(ADMIN_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8', ...SECURITY, 'Content-Security-Policy': ADMIN_CSP, 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex' } });
      if (url.pathname === '/admin.js') return new Response(ADMIN_JS, { headers: { 'Content-Type': 'text/javascript; charset=utf-8', ...SECURITY } });
      if (url.pathname === '/admin.css') return new Response(ADMIN_CSS, { headers: { 'Content-Type': 'text/css; charset=utf-8', ...SECURITY } });
      if (!env.DB) return json({ error: 'no-database' }, 503, cors);
      await ensureSchema(env.DB);
      if (url.pathname.startsWith('/api/admin/')) return await admin(request, env, url);
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...SECURITY, ...cors } });
      let res;
      if (request.method === 'GET' && url.pathname === '/api/reviews') res = await listReviews(url, env);
      else if (request.method === 'POST' && url.pathname === '/api/reviews') res = await postReview(request, env);
      else {
        const m = url.pathname.match(/^\/api\/reviews\/(\d+)\/report$/);
        if (request.method === 'POST' && m) res = await reportReview(request, env, Number(m[1]));
        else if (request.method === 'POST' && url.pathname === '/api/views') res = await countView(request, env);
        else if (url.pathname === '/') res = json({ service: 'The People Workshop reviews', ok: true });
        else res = json({ error: 'not-found' }, 404);
      }
      for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
      return res;
    } catch (e) {
      return json({ error: 'server' }, 500, cors);
    }
  },
};
