/* The People Workshop: how a locomotive's card and page are drawn.
   Shared by the site (app.js) and by tools/build.mjs, which writes the pages in locos/. */
(g => {
  'use strict';
  const SITE = 'https://fradeke2.github.io/the-people-workshop/';
  const UI = {
    template: 'Template', preparing: 'In preparation', available: 'Available',
    comingSoon: 'Coming soon', linkToAdd: 'Link to be added', 
    count: n => n + (n > 1 ? ' locomotives' : ' locomotive'),
    none: 'No locomotives published yet. The card below is a template.',
    kuid: 'KUID', trainz: 'Compatibility',
    version: 'Version', released: 'Released', size: 'File size', download: 'Download', downloads: 'Downloads', install: 'How to install it', started: 'Once the file is downloaded', steps: ['Open Content Manager from the Trainz launcher', 'Import the .cdp file', 'If a dependency is missing, get it from the Download Station'], copyLink: 'Copy link', linkCopied: 'Link copied', more: 'More from the Depot',
    verify: 'Verify your download (SHA-256)', deps: 'Dependencies', depsNone: 'No dependencies',
    depsHint: 'Search these KUIDs in Content Manager or on the Download Station.',
    changelog: 'Version history', credits: 'Credits', back: 'Depot', copy: 'Copy', copied: 'Copied',
    prev: 'Previous image', next: 'Next image', imageOf: (i, n) => `Image ${i} of ${n}`,
    notFound: 'There is no locomotive at this address', about: 'About',
    licence: "Free for personal use in Trainz. Don't re-upload it, sell it or claim it as your own.", readLicence: 'Read the licence',
    done: 'Done', wip: 'In progress', todo: 'To do', viewLoco: 'View locomotive',
    nav: {home: 'The People Workshop', depot: 'Depot', contact: 'Contact and legal'}
  };

  /* root: path to the site's folder ('' or '../../'); home: address of the main page;
     inPage: open locomotives inside the main page (#loco-id) instead of on their own page */
  function create({root = '', home = '', inPage = false} = {}) {
  /* ---------- Safety helpers ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  /* Only https links are rendered, so a bad entry can never become a javascript: link */
  const safeUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
  /* Images must be the site's own files under assets/ */
  const safeImg = p => typeof p === 'string' && /^assets\/[\w\-/]+\.(jpe?g|png|webp)$/i.test(p) && !p.includes('..') ? root + p : '';
  /* Keep tokens such as Z-6 or P38-0001 on one line */
  const nobreak = s => String(s ?? '').split(' ').map(w => w.includes('-') ? `<span class="nw">${esc(w)}</span>` : esc(w)).join(' ');
  const okId = id => typeof id === 'string' && /^[a-z0-9-]+$/.test(id);
  const tr = v => v && typeof v === 'object' ? (v.en || '') : (v || '');
  const fmtDate = d => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); if (!m) return esc(d);
    return new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}).format(new Date(+m[1], m[2] - 1, +m[3]));
  };
  const locoHref = l => inPage ? '#loco-' + l.id : `${root}locos/${l.id}/`;

  /* Silhouette drawn from the real wheel arrangement: small truck wheels, big drivers */
  const art = (l = {}) => {
    const groups = String(l.wheels || '2-12-2').split('-').map(n => Math.max(0, Math.round((parseInt(n, 10) || 0) / 2)));
    const axles = [];
    groups.forEach((n, gi) => { const drv = gi > 0 && gi < groups.length - 1; for (let k = 0; k < n; k++) axles.push({r: drv ? 10 : 6.5, gap: k === 0 && gi > 0}); });
    const span = axles.reduce((t, a, i) => t + a.r * 2 + (i ? (a.gap ? 7 : 2.5) : 0), 0);
    let x = 120 - span / 2;
    const wheels = axles.map((a, i) => { if (i) x += a.gap ? 7 : 2.5; const cx = x + a.r; x += a.r * 2; return `<circle cx="${cx.toFixed(1)}" cy="${98 - a.r}" r="${a.r}" fill="#151518" stroke="#88878c" stroke-width="2.5"/>`; }).join('');
    const left = Math.max(10, 120 - span / 2 - 8), right = Math.min(230, 120 + span / 2 + 6), len = right - left;
    return `<svg viewBox="0 0 240 110" aria-hidden="true"><rect y="98" width="240" height="4" fill="#38383d"/><g fill="#2a2a2e"><rect x="${left + 10}" y="46" width="${len * 0.66}" height="30" rx="4"/><rect x="${left + 18}" y="28" width="10" height="20"/><rect x="${left + 15}" y="24" width="16" height="5"/><path d="M${left + len * 0.36} 46q0-12 12-12t12 12z"/><rect x="${left + 10 + len * 0.62}" y="26" width="${len * 0.2}" height="52" rx="3"/><rect x="${left + 14 + len * 0.62}" y="34" width="${len * 0.09}" height="14" fill="#151518"/><rect x="${left + 4}" y="74" width="${len - 4}" height="6" fill="#202024"/>${wheels}</g></svg>`;
  };
  /* First game of each trainz-build number (wiki.trainzsimulator.com, "Trainz-build" number) */
  const GAMES = {'2.9': 'TS2009', '3.0': 'TS2009 SP1', '3.1': 'TS2009 SP2', '3.2': 'TS2010', '3.3': 'TS2010 SP2', '3.4': 'TS2010 SP4', '3.5': 'TS12', '3.7': 'TS12 SP1',
    '4.2': 'TANE', '4.3': 'TANE SP1', '4.5': 'TANE SP2', '4.6': 'TRS19', '4.7': 'TRS19 SP2', '4.8': 'TRS19 SP3', '4.9': 'TRS19 SP4', '5.0': 'TRS19 SP5',
    '5.1': 'TRS22', '5.2': 'TRS22 SP1', '5.3': 'TRS22 SP2', '5.4': 'TRS22 SP3', '5.5': 'TRS22 SP4', '5.6': 'TRS22 SP5', '5.7': 'TRS22 SP7', '5.8': 'TRS22 SP8'};
  const compat = l => (l.trainz || []).map(t => { const g = GAMES[(/^Build (\d\.\d)\+$/.exec(t) || [])[1]]; return g ? `${t} (${g} or later)` : t; }).join(', ');
  const icon = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const chevron = icon('<path d="m9 18 6-6-6-6"/>');
  const state = l => l.template || l.status === 'preparing' ? `<span class="state"><i class="dot wip"></i>${l.template ? UI.template : UI.preparing}</span>` : '';
  const builds = l => esc(compat(l));
  const downloads = l => safeUrl(l.link) ? `<span data-dl-row hidden><span data-dl="${esc(l.id)}"></span> ${UI.downloads.toLowerCase()}</span>` : '';
  /* Light WebP versions made by tools/images.py; the browser picks the size it needs */
  const srcset = src => [480, 960, 1600].map(w => `${src.replace(/\.\w+$/, '')}-${w}.webp ${w}w`).join(', ');
  const picture = (src, alt, sizes, extra = 'loading="lazy"') => `<img src="${esc(src)}" srcset="${esc(srcset(src))}" sizes="${sizes}" alt="${esc(alt)}" width="1600" height="824" ${extra}>`;
  const cover = (l, sizes) => { const src = safeImg((l.images || [])[0]); return src ? picture(src, '', sizes) : art(l); };
  const meta = l => `<p class="meta"><span>${esc(l.wheels)}</span><span>${esc(tr(l.railway))}</span></p>`;

  /* Depot card */
  const card = l => `
    <a class="card" id="card-${esc(l.id)}" href="${locoHref(l)}">
      <div class="art">${cover(l, '(min-width:1200px) 510px, (min-width:700px) 46vw, 94vw')}</div>
      <div class="in">
        <div><h3>${nobreak(l.name)}</h3>${meta(l)}</div>
        <p>${nobreak(tr(l.desc))}</p>
        <div class="card-foot">${state(l)}${builds(l) ? `<span>${builds(l)}</span>` : ''}${downloads(l)}</div>
      </div>
    </a>`;
  /* Compact row for the home page */
  const line = l => `<a class="line" href="${locoHref(l)}"><div class="art">${cover(l, '(min-width:700px) 200px, 112px')}</div><div><h3>${nobreak(l.name)}</h3>${meta(l)}</div>${chevron}</a>`;

  /* ---------- Home page blocks, written into index.html by tools/build.mjs ---------- */
  const HERO_SIZES = '(min-width:900px) calc(100vw - 240px), 134vw';
  const featuredOf = locos => { const w = locos.filter(l => safeImg((l.images || [])[0])); return w.find(l => l.status !== 'preparing') || w[0]; };
  const hero = l => l ? `<a class="hero-feature" href="${locoHref(l)}">${picture(safeImg(l.images[0]), `${l.name}, a ${l.wheels} steam locomotive, in Trainz`, HERO_SIZES, 'fetchpriority="high"')}<span class="caption"><b>${esc(l.name)}</b><span>${esc(l.wheels)}</span><span>${esc(tr(l.railway))}</span>${state(l)}</span></a>` : '';
  /* Only once the depot is long enough for a shortlist to help (7 released locomotives) */
  const latest = locos => {
    const out = locos.filter(l => l.released && l.status !== 'preparing');
    return out.length < 7 ? '' : [...out].sort((a, b) => b.released.localeCompare(a.released)).slice(0, 3).map(line).join('');
  };
  const workbench = (projects, locos) => projects.filter(p => (p.stages || []).length).map(p => {
    const st = p.stages.filter(x => ['done', 'wip', 'todo'].includes(x.status));
    const loco = locos.find(l => l.id === p.loco), pic = loco && safeImg((loco.images || [])[0]);
    return `<article class="wb">
        ${pic ? `<div class="wb-pic">${picture(pic, p.name, '(min-width:1000px) 600px, 94vw')}</div>` : ''}
        <div class="wb-in">
          <h3>${esc(p.name)}</h3>
          ${loco ? meta(loco) : ''}
          <ol class="stages">${st.map(x => `<li class="stage ${x.status}"><i class="dot"></i><span>${esc(tr(x.name))}</span><span>${UI[x.status]}</span></li>`).join('')}</ol>
          ${p.note || loco ? `<p class="wb-foot">${p.note ? `<span>${esc(tr(p.note))}</span>` : ''}${loco ? `<a href="${locoHref(loco)}">${UI.viewLoco}</a>` : ''}</p>` : ''}
        </div>
      </article>`;
  }).join('');
  const news = items => [...items].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 3)
    .map(n => `<li class="news-row"><span class="news-date">${fmtDate(n.date)}</span><div><b>${nobreak(tr(n.title))}</b><p class="sub">${nobreak(tr(n.text))}</p></div></li>`).join('');
  const community = items => items.filter(c => safeUrl(c.url)).map(c => `<li class="row"><a class="row-link" href="${esc(safeUrl(c.url))}" rel="noopener noreferrer"><b>${esc(tr(c.name))}</b><span class="sub">${esc(tr(c.text))}</span></a></li>`).join('');

  const back = icon('<path d="m15 18-6-6 6-6"/>');
  function detail(l, locos = []){
    if (!l) return `<a class="back" href="${home}#depot">${back}${UI.back}</a><p class="empty-note">${UI.notFound}</p>`;
    const imgs = (l.images || []).map(safeImg).filter(Boolean);
    const slides = imgs.length ? imgs.map((src, i) => `<figure class="slide">${picture(src, imgs.length > 1 ? `${l.name}, ${UI.imageOf(i + 1, imgs.length)}` : l.name, '(min-width:1100px) 640px, 94vw', i ? 'loading="lazy"' : 'fetchpriority="high"')}</figure>`).join('') : `<figure class="slide art-slide">${art(l)}</figure>`;
    const link = safeUrl(l.link);
    /* The next three locomotives in the list, starting over at the end */
    const at = locos.indexOf(l), others = locos.length > 1 ? [...locos.slice(at + 1), ...locos.slice(0, at)].slice(0, 3) : [];
    const hash = /^[a-f0-9]{64}$/i.test(l.sha256 || '') ? l.sha256.toLowerCase() : '';
    /* Wheel arrangement and railway are under the title; the history starts with the second version */
    const rows = [[UI.trainz, compat(l)], [UI.kuid, l.kuid], [UI.version, l.version], [UI.released, l.released && fmtDate(l.released)]]
      .filter(r => r[1]).map(r => `<li class="row">${r[0]}<span class="val">${r[0] === UI.released ? r[1] : esc(r[1])}</span></li>`).join('')
      + (link ? `<li class="row" data-dl-row hidden>${UI.downloads}<span class="val" data-dl="${esc(l.id)}"></span></li>` : '');
    const deps = !Array.isArray(l.deps) ? '' : l.deps.length ? `<ul class="list">${l.deps.map(d => `<li class="row"><div class="dep"><b>${esc(d.name)}</b><code>${esc(d.kuid)}</code></div>${safeUrl(d.url) ? `<a href="${esc(safeUrl(d.url))}" rel="noopener noreferrer">↗</a>` : ''}<button class="btn tinted mini" type="button" data-copy="${esc(d.kuid)}">${UI.copy}</button></li>`).join('')}</ul><p class="foot">${UI.depsHint}</p>` : `<p class="foot">${UI.depsNone}</p>`;
    const log = (l.changelog || []).length > 1 ? `<ul class="list">${l.changelog.map(c => `<li class="row"><div><b>${esc(c.version)}</b><span class="sub">${esc(tr(c.notes))}</span></div><span class="val">${fmtDate(c.date)}</span></li>`).join('')}</ul>` : '';
    return `
      <div class="back-row"><a class="back" href="${home}#card-${esc(l.id)}">${back}${UI.back}</a></div>
      <header class="d-head">
        <h1 class="large-title">${esc(l.name)}</h1>
        <p class="meta"><span>${esc(l.wheels)}</span><span>${esc(tr(l.railway))}</span>${state(l)}</p>
      </header>
      <div class="d-grid">
        <div class="d-main">
          <div class="gallery" tabindex="0" aria-label="${esc(l.name)}">
            <div class="slides">${slides}</div>
            ${imgs.length > 1 ? `<button class="gal-btn prev" type="button" aria-label="${UI.prev}">${chevron}</button><button class="gal-btn next" type="button" aria-label="${UI.next}">${chevron}</button><p class="gal-count" aria-live="polite">${UI.imageOf(1, imgs.length)}</p>` : ''}
          </div>
          <div class="d-text">
          <h2 class="hdr">${UI.about}</h2>
          <p class="d-desc">${nobreak(tr(l.desc))}</p>
          ${l.features ? `<p class="d-desc">${nobreak(tr(l.features))}</p>` : ''}
          ${log ? `<h2 class="hdr">${UI.changelog}</h2>${log}` : ''}
          </div>
        </div>
        <aside class="d-side">
          <div class="dl">
            ${link ? `<a class="btn prominent full" href="${esc(link)}" rel="noopener noreferrer">${UI.download}${l.size ? ` <span class="size">${esc(l.size)}</span>` : ''}</a>` : `<span class="btn tinted full off">${l.status === 'preparing' ? UI.comingSoon : UI.linkToAdd}</span>`}
            ${link ? `<div class="after" role="status"><div data-after hidden>
              <p><b>${UI.started}</b></p>
              <ol>${UI.steps.map(t => `<li>${t}</li>`).join('')}</ol>
            </div></div>` : ''}
            <p class="dl-links">${link ? `<a href="${home}#install">${UI.install}</a>` : ''}<button class="text-btn" type="button" data-copy="${SITE}locos/${esc(l.id)}/" data-label="${UI.copyLink}" data-done="${UI.linkCopied}" aria-live="polite">${UI.copyLink}</button></p>
            ${hash ? `<details class="hash"><summary>${UI.verify}</summary><code>${hash}</code></details>` : ''}
          </div>
          <div class="d-specs">
          ${rows ? `<ul class="list">${rows}</ul>` : ''}
          ${deps ? `<h2 class="hdr">${UI.deps}</h2>${deps}` : ''}
          ${l.credits ? `<h2 class="hdr">${UI.credits}</h2><p class="foot">${esc(l.credits)}</p>` : ''}
          <p class="foot">${UI.licence} <a href="${home}#licence">${UI.readLicence}</a></p>
          </div>
        </aside>
      </div>
      ${others.length ? `<section class="group"><h2 class="title-2">${UI.more}</h2><div class="lines">${others.map(line).join('')}</div></section>` : ''}`;
  }

  return {esc, nobreak, safeUrl, safeImg, okId, tr, fmtDate, compat, srcset, HERO_SIZES, featuredOf, locoHref, card, hero, latest, workbench, news, community, detail};
  }

  const api = {UI, SITE, create};
  if (typeof module === 'object' && module.exports) module.exports = api; else g.WorkshopRender = api;
})(typeof window === 'object' ? window : globalThis);
