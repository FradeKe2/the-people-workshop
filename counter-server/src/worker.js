// ───────────────────────────────────────────────────────────────────────────
// The People Workshop: contact form and anonymous visit counter (Cloudflare Worker + D1)
//
// Messages: topic, name, e-mail address, text and date, readable only on /admin,
// deleted after 12 months. Visits: one number per page and per day.
// No IP address is stored and no cookie is set.
//
// Settings (Worker → Settings → Variables and Secrets):
//   ADMIN_TOKEN      secret, required for /admin (at least 24 characters)
//   DISCORD_WEBHOOK  secret, optional: tells a private Discord channel that a message arrived
//   ALLOWED_ORIGINS  optional, default https://fradeke2.github.io
//   LOCOS            optional, comma-separated locomotive ids counted
// Binding (Worker → Settings → Bindings): D1 database named DB.
// ───────────────────────────────────────────────────────────────────────────

const DEFAULT_ORIGINS = 'https://fradeke2.github.io';
const DEFAULT_LOCOS = 'p38-0001,np-z-6,np-z-8,prr-q1,sp-gs-1';
const PAGES = ['home', 'depot', 'contact'];
const TOPICS = { question: 'Question', bug: 'Problem with a locomotive', permission: 'Permission', takedown: 'Copyright or takedown', privacy: 'Privacy', security: 'Security' };
const LEGAL = ['takedown', 'privacy', 'security'];   // always announced, even if the filter reacts
const YEAR = 365 * 86_400_000;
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
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS views (page TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (page, day))'),
    db.prepare(`CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, topic TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL,
      body TEXT NOT NULL, created INTEGER NOT NULL, flagged INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0)`),
  ]);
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
  return json({ ok: true });   // totals are private: only /admin shows them
}

/* ───────── Contact form ───────── */

const hasInsult = makeFilter(LISTS);
const clean = (v, oneLine) => {
  let t = String(v ?? '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '');
  if (oneLine) t = t.replace(/\s+/g, ' ');
  return t.replace(/\n{3,}/g, '\n\n').trim();
};

/* At most 3 messages in 10 minutes from one connection. The address is scrambled with a random key,
   kept in memory only, and forgotten after 10 minutes or when the Worker restarts. */
const recent = new Map();
let key = null;
async function tooMany(request) {
  key = key || crypto.getRandomValues(new Uint8Array(16));
  const ip = new TextEncoder().encode(request.headers.get('CF-Connecting-IP') || '');
  const buf = new Uint8Array(key.length + ip.length); buf.set(key); buf.set(ip, key.length);
  const id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].slice(0, 12).join('.');
  const now = Date.now();
  for (const [k, v] of recent) if (now - v[v.length - 1] > 600_000) recent.delete(k);
  const times = (recent.get(id) || []).filter(t => now - t < 600_000);
  if (times.length >= 3) return true;
  recent.set(id, [...times, now]);
  return false;
}

async function receiveMessage(request, env, ctx) {
  if (!cors(request, env)['Access-Control-Allow-Origin']) return json({ error: 'origin' }, 403);
  const raw = await request.text();
  let b; try { b = raw.length <= 20_000 ? JSON.parse(raw) : null; } catch { b = null; }
  if (!b || typeof b !== 'object') return json({ error: 'invalid' }, 400);
  // Hidden field filled in, or sent in under 3 seconds: a bot. Pretend it worked.
  if (b.website || !(Number(b.elapsed) >= 3000)) return json({ ok: true });
  const topic = String(b.topic || ''), name = clean(b.name, true), email = clean(b.email, true), body = clean(b.message);
  if (!Object.hasOwn(TOPICS, topic)) return json({ error: 'topic' }, 400);
  if ([...name].length > 80) return json({ error: 'name' }, 400);
  if (email.length > 254 || !/^[^\s@<>"',;:()\[\]\\]+@[^\s@<>"',;:()\[\]\\]+\.[^\s@<>"',;:()\[\]\\.]{2,}$/.test(email)) return json({ error: 'email' }, 400);
  if ([...body].length < 10 || [...body].length > 4000) return json({ error: 'message' }, 400);
  if (await tooMany(request)) return json({ error: 'busy' }, 429);

  const now = Date.now(), db = env.DB;
  const same = await db.prepare('SELECT 1 AS x FROM messages WHERE body = ? AND created > ?').bind(body, now - 86_400_000).first();
  if (same) return json({ ok: true });
  const last = await db.prepare('SELECT COUNT(*) AS n FROM messages WHERE created > ?').bind(now - 600_000).first();
  if (last.n >= 40) return json({ error: 'busy' }, 429);
  const flagged = hasInsult(name) || hasInsult(email.replace(/[@.]/g, ' ')) || hasInsult(body) ? 1 : 0;
  await db.batch([
    db.prepare('DELETE FROM messages WHERE created < ?').bind(now - YEAR),
    db.prepare('INSERT INTO messages (topic, name, email, body, created, flagged) VALUES (?, ?, ?, ?, ?, ?)').bind(topic, name, email, body, now, flagged),
  ]);
  // The notice says only that something arrived: no name, address or text leaves this server.
  if (/^https:\/\/(discord|discordapp)\.com\/api\/webhooks\//.test(env.DISCORD_WEBHOOK || '') && (!flagged || LEGAL.includes(topic))) {
    ctx.waitUntil(fetch(env.DISCORD_WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: `New message on the Workshop: ${TOPICS[topic]}. Read it on ${new URL(request.url).origin}/admin` }) }).catch(() => {}));
  }
  return json({ ok: true });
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
  if (request.method === 'GET' && url.pathname === '/api/admin/messages') {
    await db.prepare('DELETE FROM messages WHERE created < ?').bind(Date.now() - YEAR).run();
    const { results } = await db.prepare('SELECT * FROM messages ORDER BY done, flagged, id DESC LIMIT 300').all();
    return json({ messages: results.map(m => ({ ...m, topic: TOPICS[m.topic] || m.topic })) });
  }
  const m = url.pathname.match(/^\/api\/admin\/messages\/(\d+)\/(done|reopen|delete)$/);
  if (request.method === 'POST' && m) {
    if (m[2] === 'delete') await db.prepare('DELETE FROM messages WHERE id = ?').bind(Number(m[1])).run();
    else await db.prepare('UPDATE messages SET done = ? WHERE id = ?').bind(m[2] === 'done' ? 1 : 0, Number(m[1])).run();
    return json({ ok: true });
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
<meta name="robots" content="noindex, nofollow"><title>Admin · The People Workshop</title>
<link rel="stylesheet" href="/admin.css"></head>
<body><main>
  <h1>The People Workshop</h1>
  <form id="login" autocomplete="off">
    <label for="token">Admin token</label>
    <div class="line"><input id="token" type="password" autocomplete="off" spellcheck="false" required><button type="submit">Open</button></div>
    <p class="note">The token stays in this tab's memory only. Closing the tab logs you out.</p>
    <p class="err" id="err" role="alert"></p>
  </form>
  <section id="panel" hidden>
    <h2>Messages <span id="count"></span></h2>
    <p class="note">Deleted automatically after 12 months. If you reply, the person sees the address you write from.</p>
    <div id="messages"></div>
    <h2>Visits</h2>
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
.msg{background:var(--cell);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-bottom:10px}.msg.done{opacity:.6}
.msg header{display:flex;flex-wrap:wrap;gap:2px 12px;align-items:baseline}.msg header span{color:var(--sub);font-size:14px}
.msg p{white-space:pre-wrap;overflow-wrap:anywhere;margin:10px 0 14px}.msg a{color:var(--text);overflow-wrap:anywhere}
summary{cursor:pointer;color:var(--sub);margin:10px 0}button.quiet{background:none;border:1px solid var(--line)}.msg button{padding:7px 12px;font-size:14px}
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
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  function message(m) {
    const act = what => async () => { try { await api('messages/' + m.id + '/' + what, 'POST'); await loadMessages(); } catch (x) { alertLine(x); } };
    const done = el('button', { type: 'button', textContent: m.done ? 'Reopen' : 'Mark as done', className: m.done ? 'quiet' : '' }); done.onclick = act(m.done ? 'reopen' : 'done');
    const del = el('button', { type: 'button', textContent: 'Delete', className: 'quiet' });
    del.onclick = () => { if (del.dataset.sure) return act('delete')(); del.dataset.sure = '1'; del.textContent = 'Really delete?'; setTimeout(() => { del.dataset.sure = ''; del.textContent = 'Delete'; }, 4000); };
    const mail = el('a', { textContent: m.email, href: 'mailto:' + encodeURIComponent(m.email).replace('%40', '@') + '?subject=' + encodeURIComponent('Re: your message to The People Workshop') });
    const text = el('p', { textContent: m.body });
    const head = el('header', {}, el('b', { textContent: m.topic }), el('span', { textContent: new Date(m.created).toLocaleString() }));
    const from = el('div', {}, (m.name || 'No name') + ' · ', mail);
    // A message with insults stays folded, sender included, until you choose to read it
    const inside = m.flagged ? el('details', {}, el('summary', { textContent: 'This message contains insults. Show it anyway' }), from, text) : el('div', {}, from, text);
    return el('article', { className: 'msg' + (m.done ? ' done' : '') }, head, inside, el('div', { className: 'line' }, done, del));
  }
  function alertLine(x) { $('count').textContent = 'Error: ' + x.message; }
  async function loadMessages() {
    const { messages } = await api('messages'), open = messages.filter(m => !m.done).length;
    $('count').textContent = open ? '(' + open + ')' : '';
    $('messages').replaceChildren(...(messages.length ? messages.map(message) : [el('p', { className: 'note', textContent: 'No messages' })]));
  }
  async function load() {
    await loadMessages();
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
  async fetch(request, env, ctx) {
    const url = new URL(request.url), path = url.pathname;
    let res;
    try {
      if (path === '/admin' || path === '/admin/') return file(ADMIN_HTML, 'text/html', { 'Content-Security-Policy': ADMIN_CSP, 'X-Robots-Tag': 'noindex' });
      if (path === '/admin.js') return file(ADMIN_JS, 'text/javascript');
      if (path === '/admin.css') return file(ADMIN_CSS, 'text/css');
      if (path === '/') return json({ service: 'The People Workshop contact form and visit counter', ok: true });
      if (path.startsWith('/api/reviews')) res = json({ error: 'reviews-closed' }, 410);
      else if (request.method === 'OPTIONS') res = new Response(null, { status: 204 });
      else if (!env.DB) res = json({ error: 'no-database' }, 503);
      else {
        await ensureSchema(env.DB);
        if (path.startsWith('/api/admin/')) return await admin(request, env, url);
        if (request.method === 'POST' && path === '/api/views') res = await countView(request, env);
        else if (request.method === 'POST' && path === '/api/messages') res = await receiveMessage(request, env, ctx);
        else res = json({ error: 'not-found' }, 404);
      }
    } catch { res = json({ error: 'server' }, 500); }
    for (const [k, v] of Object.entries(cors(request, env))) res.headers.set(k, v);
    return res;
  },
};
