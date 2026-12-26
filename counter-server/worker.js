// ───────────────────────────────────────────────────────────────────────────
// The People Workshop: anonymous visit counter (Cloudflare Worker + D1)
//
// Keeps one number per page and per day. Nothing else: no IP address, no cookie,
// no account, no browser details. Reviews were removed: nothing can be posted.
//
// Settings (Worker → Settings → Variables and Secrets):
//   ADMIN_TOKEN      secret, required for /admin (at least 24 characters)
//   ALLOWED_ORIGINS  optional, default https://fradeke2.github.io
//   LOCOS            optional, comma-separated locomotive ids counted
// Binding (Worker → Settings → Bindings): D1 database named DB.
// ───────────────────────────────────────────────────────────────────────────

const DEFAULT_ORIGINS = 'https://fradeke2.github.io';
const DEFAULT_LOCOS = 'p38-0001,np-z-6,np-z-8,prr-q1,sp-gs-1';
const PAGES = ['home', 'depot', 'contact'];
const OLD_TABLES = ['reviews', 'words'];   // left by the former reviews system

const SECURITY = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
};
const ADMIN_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'";
const list = s => s.split(',').map(x => x.trim()).filter(Boolean);
const day = ms => new Date(ms).toISOString().slice(0, 10);
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...SECURITY } });
const file = (body, type, extra = {}) => new Response(body, { headers: { 'Content-Type': type + '; charset=utf-8', ...SECURITY, ...extra } });

let ready = false;
async function ensureSchema(db) {
  if (ready) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS views (page TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (page, day))').run();
  ready = true;
}

function cors(request, env) {
  const origin = request.headers.get('Origin') || '';
  if (!list(env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).includes(origin)) return { Vary: 'Origin' };
  return { 'Access-Control-Allow-Origin': origin, Vary: 'Origin', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
}

async function countView(request, env) {
  if (!cors(request, env)['Access-Control-Allow-Origin']) return json({ error: 'origin' }, 403);
  const text = await request.text();
  let page = '';
  try { if (text.length <= 200) page = String(JSON.parse(text).page || ''); } catch { /* refused below */ }
  const ok = PAGES.includes(page) || (page.startsWith('loco-') && list(env.LOCOS || DEFAULT_LOCOS).includes(page.slice(5)));
  if (!ok) return json({ error: 'page' }, 404);
  await env.DB.prepare('INSERT INTO views (page, day, n) VALUES (?, ?, 1) ON CONFLICT (page, day) DO UPDATE SET n = n + 1').bind(page, day(Date.now())).run();
  const row = await env.DB.prepare('SELECT SUM(n) AS total FROM views WHERE page = ?').bind(page).first();
  return json({ ok: true, views: row.total || 0 });
}

/* ───────── Admin ───────── */

async function isAdmin(request, env) {
  const token = env.ADMIN_TOKEN || '', given = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (token.length < 24 || !given) return false;
  const hash = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([hash(token), hash(given)]);
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function admin(request, env, url) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return json({ error: 'origin' }, 403);
  if (!(await isAdmin(request, env))) return json({ error: (env.ADMIN_TOKEN || '').length < 24 ? 'no-token-set' : 'auth' }, 401);
  const db = env.DB;
  const hasReviews = async () => !!(await db.prepare("SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = 'reviews'").first());

  if (request.method === 'GET' && url.pathname === '/api/admin/views') {
    const now = Date.now(), DAY = 86_400_000;
    const { results: pages } = await db.prepare(
      `SELECT page, SUM(n) AS total, SUM(CASE WHEN day >= ? THEN n ELSE 0 END) AS week, SUM(CASE WHEN day = ? THEN n ELSE 0 END) AS today
       FROM views GROUP BY page ORDER BY total DESC`).bind(day(now - 6 * DAY), day(now)).all();
    const { results: days } = await db.prepare('SELECT day, SUM(n) AS n FROM views WHERE day >= ? GROUP BY day ORDER BY day DESC').bind(day(now - 29 * DAY)).all();
    const old = (await hasReviews()) ? (await db.prepare('SELECT COUNT(*) AS n FROM reviews').first()).n : null;
    return json({ pages, days, oldReviews: old });
  }
  if (request.method === 'POST' && url.pathname === '/api/admin/delete-old-reviews') {
    await db.batch(OLD_TABLES.map(t => db.prepare(`DROP TABLE IF EXISTS ${t}`)));
    return json({ ok: true });
  }
  return json({ error: 'not-found' }, 404);
}

const ADMIN_HTML = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Visits · The People Workshop</title>
<link rel="stylesheet" href="/admin.css"></head>
<body><main>
  <h1>Visits</h1>
  <form id="login" autocomplete="off">
    <label for="token">Admin token</label>
    <div class="line"><input id="token" type="password" autocomplete="off" spellcheck="false" required><button type="submit">Open</button></div>
    <p class="note">The token stays in this tab's memory only. Closing the tab logs you out.</p>
    <p class="err" id="err" role="alert"></p>
  </form>
  <section id="panel" hidden>
    <p class="note">Page views. Reloading a page counts again. No visitor is identified.</p>
    <table><thead><tr><th>Page</th><th>Today</th><th>7 days</th><th>Total</th></tr></thead><tbody id="pages"></tbody></table>
    <h2>Last 30 days</h2>
    <table><thead><tr><th>Day</th><th>Views</th></tr></thead><tbody id="days"></tbody></table>
    <div id="old" hidden>
      <h2>Old reviews</h2>
      <p class="note"><span id="old-n"></span> still stored here, no longer visible anywhere on the site.</p>
      <button type="button" id="old-del">Delete them for good</button>
    </div>
  </section>
</main><script src="/admin.js"></script></body></html>`;

const ADMIN_CSS = `:root{color-scheme:dark;--bg:#0c0d0f;--cell:#17191c;--line:#2a2d31;--text:#f2f2f4;--sub:#a1a4aa;--accent:#9b111e}
*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
main{max-width:760px;margin:0 auto;padding:32px 20px 64px}
h1{font-size:28px;margin:0 0 20px}h2{font-size:18px;margin:28px 0 8px}
label{display:block;font-weight:600;margin-bottom:6px}.line{display:flex;gap:8px;flex-wrap:wrap}
input{flex:1;min-width:200px;background:var(--cell);color:var(--text);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font:inherit}
button{background:var(--accent);color:#fff;border:0;border-radius:10px;padding:10px 16px;font:inherit;font-weight:600;cursor:pointer}
button:focus-visible,input:focus-visible{outline:2px solid #fff;outline-offset:2px}
.note{color:var(--sub);font-size:14px}.err{color:#ff8a8a;min-height:1.4em}
table{width:100%;border-collapse:collapse;background:var(--cell);border-radius:14px;overflow:hidden}
th,td{padding:10px 14px;text-align:right;border-top:1px solid var(--line);font-variant-numeric:tabular-nums}
th:first-child{text-align:left;font-weight:500}thead th{color:var(--sub);font-size:14px;font-weight:600;border-top:0}`;

const ADMIN_JS = `(() => {
  'use strict';
  let token = '';
  const $ = id => document.getElementById(id);
  const NAMES = { home: 'Home', depot: 'Depot', contact: 'Contact & Legal' };
  async function api(path, method) {
    const res = await fetch('/api/admin/' + path, { method: method || 'GET', cache: 'no-store', credentials: 'omit', headers: { Authorization: 'Bearer ' + token } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || String(res.status));
    return data;
  }
  const row = (...cells) => { const tr = document.createElement('tr'); cells.forEach((c, i) => { const e = document.createElement(i ? 'td' : 'th'); e.textContent = String(c); tr.append(e); }); return tr; };
  async function load() {
    const d = await api('views'), sum = k => d.pages.reduce((a, p) => a + (p[k] || 0), 0);
    $('pages').replaceChildren(...d.pages.map(p => row(NAMES[p.page] || p.page.replace(/^loco-/, 'Locomotive: '), p.today, p.week, p.total)), row('All pages', sum('today'), sum('week'), sum('total')));
    $('days').replaceChildren(...(d.days.length ? d.days.map(x => row(x.day, x.n)) : [row('No visits yet', '')]));
    $('old').hidden = d.oldReviews === null;
    $('old-n').textContent = d.oldReviews + (d.oldReviews === 1 ? ' review is' : ' reviews are');
  }
  $('login').addEventListener('submit', async e => {
    e.preventDefault(); token = $('token').value.trim(); $('err').textContent = '';
    try { await load(); $('login').hidden = true; $('panel').hidden = false; $('token').value = ''; }
    catch (x) { token = ''; $('err').textContent = x.message === 'auth' ? 'Wrong token.' : x.message === 'no-token-set' ? 'No ADMIN_TOKEN secret is set on the Worker.' : 'Error: ' + x.message; }
  });
  const del = $('old-del');
  del.addEventListener('click', async () => {
    if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Really delete? This cannot be undone'; setTimeout(() => { del.dataset.sure = ''; del.textContent = 'Delete them for good'; }, 5000); return; }
    try { await api('delete-old-reviews', 'POST'); await load(); } catch (x) { del.textContent = 'Error: ' + x.message; }
  });
})();`;

/* ───────── Router ───────── */

export default {
  async fetch(request, env) {
    const url = new URL(request.url), path = url.pathname;
    let res;
    try {
      if (path === '/admin' || path === '/admin/') return file(ADMIN_HTML, 'text/html', { 'Content-Security-Policy': ADMIN_CSP, 'X-Robots-Tag': 'noindex' });
      if (path === '/admin.js') return file(ADMIN_JS, 'text/javascript');
      if (path === '/admin.css') return file(ADMIN_CSS, 'text/css');
      if (path === '/') return json({ service: 'The People Workshop visit counter', ok: true });
      if (path.startsWith('/api/reviews')) res = json({ error: 'reviews-closed' }, 410);
      else if (request.method === 'OPTIONS') res = new Response(null, { status: 204 });
      else if (!env.DB) res = json({ error: 'no-database' }, 503);
      else {
        await ensureSchema(env.DB);
        if (path.startsWith('/api/admin/')) return await admin(request, env, url);
        res = request.method === 'POST' && path === '/api/views' ? await countView(request, env) : json({ error: 'not-found' }, 404);
      }
    } catch { res = json({ error: 'server' }, 500); }
    for (const [k, v] of Object.entries(cors(request, env))) res.headers.set(k, v);
    return res;
  },
};
