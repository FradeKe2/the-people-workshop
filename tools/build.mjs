#!/usr/bin/env node
/* Regenerates everything that comes from assets/data.js:
     locos/<id>/index.html   one real page per locomotive
     index.html              cards, scene, workbench and news (between the build markers)
     feed.xml, sitemap.xml
   Run from anywhere after editing assets/data.js or index.html:
     node tools/build.mjs
   Preview images (assets/og/<id>.jpg) are made by tools/og.py, light pictures by tools/images.py. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const {create, UI, SITE} = createRequire(import.meta.url)(path.join(ROOT, 'assets/render.js'));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => { const p = path.join(ROOT, f); fs.mkdirSync(path.dirname(p), {recursive: true}); fs.writeFileSync(p, s); };

const ctx = {window: {}};
vm.runInNewContext(read('assets/data.js'), ctx);
const DATA = ctx.window.WORKSHOP_DATA;
const R = create();                                                    // for the main page
const P = create({root: '../../', home: '../../'}); // for pages in locos/
const {esc, tr} = R;
const LOCOS = DATA.locos.filter(l => R.okId(l.id) && !l.template);

/** Replaces exactly one occurrence, or stops the build. */
function swap(s, re, to, what) {
  const n = (s.match(new RegExp(re.source, re.flags.replace('g', '') + 'g')) || []).length;
  if (n !== 1) throw new Error(`${what}: expected 1 match in index.html, found ${n}`);
  return s.replace(re, () => to);
}
const clip = (s, max) => s.length <= max ? s : s.slice(0, s.lastIndexOf(' ', max - 1)).replace(/[\s,;:.]+$/, '') + '…';

/* ---------- index.html: depot cards readable without JavaScript ---------- */
let index = read('index.html');
for (const l of LOCOS) for (const f of l.images || []) for (const w of [480, 960, 1600]) {
  const v = f.replace(/\.\w+$/, `-${w}.webp`);
  if (!fs.existsSync(path.join(ROOT, v))) throw new Error(`${v} is missing: run python3 tools/images.py`);
}
const fill = (name, html) => { index = swap(index, new RegExp(`<!--build:${name}-->[\\s\\S]*?<!--/build:${name}-->`), `<!--build:${name}-->${html}<!--/build:${name}-->`, name); };
const group = (title, inner) => inner ? `<div class="group">\n  <h2 class="title-2">${title}</h2>\n  ${inner}\n</div>` : '';
fill('cards', LOCOS.map(R.card).join(''));
fill('hero', R.hero(R.featuredOf(LOCOS)));
const latest = R.latest(LOCOS);
fill('latest', group('Latest from the Workshop', latest && `<div class="lines">${latest}</div>`));
fill('workbench', group('On the workbench', R.workbench((DATA.workbench || {}).projects || [], LOCOS)));
fill('news', R.news(DATA.news || []));
const com = R.community(DATA.community || []);
fill('community', group('Community', com && `<ul class="list">${com}</ul>`));
index = swap(index, /<p class="foot" id="count">[^<]*<\/p>/, `<p class="foot" id="count">${UI.count(LOCOS.length)}</p>`, 'count');
const version = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8);
index = swap(index, /<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${SITE}assets/og.jpg?v=${version('assets/og.jpg')}">`, 'og:image');
// Style and script addresses change with their content, so nobody gets a new page with old styles
const stamp = html => html.replace(/(assets\/(?:styles\.css|[a-z]+\.js))(?:\?v=[0-9a-f]+)?"/g, (m, f) => `${f}?v=${version(f)}"`);
index = stamp(index);
write('index.html', index);
write('404.html', stamp(read('404.html')));

/* ---------- One page per locomotive ---------- */
function ogImage(l) {
  const f = `assets/og/${l.id}.jpg`;
  if (!fs.existsSync(path.join(ROOT, f))) { console.warn(`! no preview image for ${l.id}: run python3 tools/og.py`); return 'assets/og.jpg'; }
  // The version makes Discord, Reddit… fetch the image again when it changes
  return f + '?v=' + crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8);
}
function page(l) {
  const url = `${SITE}locos/${l.id}/`, wip = l.status === 'preparing', railway = tr(l.railway);
  const title = wip ? `${l.name} for Trainz, in preparation · The People Workshop` : `${l.name} for Trainz, free download · The People Workshop`;
  const intro = `${wip ? 'In preparation' : 'Free download'}: ${l.name}, a ${l.wheels} steam locomotive for Trainz${R.compat(l) ? `, ${R.compat(l).replace(' (', ', ').replace(')', '')}` : ''}. `;
  const full = intro + tr(l.desc), image = SITE + ogImage(l);
  const crumbs = {'@type': 'BreadcrumbList', itemListElement: [
    {'@type': 'ListItem', position: 1, name: 'The People Workshop', item: SITE},
    {'@type': 'ListItem', position: 2, name: l.name, item: url}]};
  const author = {'@type': 'Person', name: 'FradeKe2'};
  const item = wip ? {'@type': 'WebPage', name: l.name, url, description: full, image, author} : {
    '@type': 'SoftwareApplication', name: `${l.name} for Trainz`, url, description: full, image, author,
    applicationCategory: 'GameApplication', softwareRequirements: `Trainz, ${R.compat(l)}`,
    softwareVersion: l.version, datePublished: l.released, fileSize: l.size, isAccessibleForFree: true,
    offers: {'@type': 'Offer', price: '0', priceCurrency: 'EUR'}};
  const ld = JSON.stringify({'@context': 'https://schema.org', '@graph': [item, crumbs]}).replace(/</g, '\\u003c');

  let s = index;
  s = swap(s, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`, 'title');
  s = swap(s, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(clip(full, 158))}">`, 'description');
  s = swap(s, /<meta name="claude:search" content="[^"]*">\n/, '', 'claude:search');
  s = s.replace(/<meta name="google-site-verification"[^>]*>\n/, ''); // only needed on the main page
  s = swap(s, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`, 'canonical');
  s = swap(s, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(l.name)} for Trainz">`, 'og:title');
  s = swap(s, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(full)}">`, 'og:description');
  s = swap(s, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`, 'og:url');
  s = swap(s, /<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${esc(image)}">`, 'og:image');
  s = swap(s, /<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${esc(`${l.name}, ${l.wheels}, ${railway}`)}">`, 'og:image:alt');
  s = swap(s, /<\/head>/, `<script type="application/ld+json">${ld}</script>\n</head>`, 'head');
  s = swap(s, /<span id="nav-title">[^<]*<\/span>/, `<span id="nav-title">${esc(l.name)}</span>`, 'nav-title');
  s = s.replace(/<script src="assets\/contact\.js[^"]*"><\/script>\n?/, ''); // the form is on the main page
  // Same frame as the main page; links and files go two folders up
  s = s.replace(/href="#/g, 'href="../../#').replace(/(href|src)="(assets\/|feed\.xml)/g, '$1="../../$2')
       .replace(/(<a class="(?:side-item|tab)" href="\.\.\/\.\.\/#depot")/g, '$1 aria-current="page"');
  s = swap(s, /<main class="screen">[\s\S]*<\/main>/, `<main class="screen">\n<section id="p-loco" data-page data-loco="${l.id}">${P.detail(l, LOCOS)}</section>\n    </main>`, 'main');
  return s.replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n<!-- Written by tools/build.mjs from index.html and assets/data.js: do not edit by hand -->\n');
}
for (const l of LOCOS) write(`locos/${l.id}/index.html`, page(l));
// Pages of locomotives that left data.js
const dir = path.join(ROOT, 'locos');
for (const d of fs.readdirSync(dir)) if (!LOCOS.some(l => l.id === d)) { fs.rmSync(path.join(dir, d), {recursive: true}); console.log('removed locos/' + d); }

/* ---------- feed.xml ---------- */
const rfc822 = d => new Date(d + 'T12:00:00Z').toUTCString().replace('GMT', '+0000');
const entry = (title, link, guid, date, text) => `    <item>
      <title>${esc(title)}</title>
      <link>${link}</link>
      <guid isPermaLink="false">${esc(guid)}</guid>
      <pubDate>${rfc822(date)}</pubDate>
      <description>${esc(text)}</description>
    </item>`;
const news = [...(DATA.news || [])].sort((a, b) => b.date.localeCompare(a.date));
const items = [
  ...news.map(n => entry(tr(n.title), SITE, `${n.date}-${tr(n.title)}`, n.date, tr(n.text))),
  ...LOCOS.filter(l => l.released).map(l => entry('New locomotive: ' + l.name, `${SITE}locos/${l.id}/`, `loco-${l.id}-${l.version || ''}`, l.released, tr(l.desc)))];
const last = news.length ? news[0].date : new Date().toISOString().slice(0, 10);
write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>The People Workshop</title>
    <link>${SITE}</link>
    <description>Free steam locomotives for the Trainz railway simulator.</description>
    <language>en</language>
    <lastBuildDate>${rfc822(last)}</lastBuildDate>
${items.join('\n')}
  </channel>
</rss>
`);

/* ---------- sitemap.xml ---------- */
const locoDate = l => [l.released, ...(l.changelog || []).map(c => c.date)].filter(Boolean).sort().pop() || last;
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[[SITE, last], ...LOCOS.map(l => [`${SITE}locos/${l.id}/`, locoDate(l)])].map(([u, d]) => `  <url>
    <loc>${u}</loc>
    <lastmod>${d}</lastmod>
  </url>`).join('\n')}
</urlset>
`);
console.log(`${LOCOS.length} locomotive page(s), feed.xml (${items.length} items) and sitemap.xml written`);
