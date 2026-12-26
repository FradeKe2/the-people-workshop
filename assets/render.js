/* The People Workshop: how a locomotive's card and page are drawn.
   Shared by the site (app.js) and by tools/build.mjs, which writes the pages in locos/. */
(g => {
  'use strict';
  const UI = {
    template: 'Template', preparing: 'In preparation', available: 'Available',
    comingSoon: 'Coming soon', linkToAdd: 'Link to be added', 
    count: n => n + (n > 1 ? ' locomotives' : ' locomotive'),
    none: 'No locomotives published yet. The card below is a template.',
    wheels: 'Wheel arrangement', railway: 'Railway', kuid: 'KUID', trainz: 'Compatibility',
    version: 'Version', released: 'Released', size: 'File size', download: 'Download', downloads: 'Downloads', views: 'Views',
    verify: 'Verify your download (SHA-256)', deps: 'Dependencies', depsNone: 'No dependencies',
    depsHint: 'Search these KUIDs in Content Manager or on the Download Station.',
    changelog: 'Version history', credits: 'Credits', back: 'Depot', copy: 'Copy', copied: 'Copied',
    prev: 'Previous image', next: 'Next image', imageOf: (i, n) => `Image ${i} of ${n}`,
    notFound: 'There is no locomotive at this address', about: 'About',
    licence: "Free for personal use in Trainz. Don't re-upload it, sell it or claim it as your own.", readLicence: 'Read the licence',
    done: 'Done', wip: 'In progress', todo: 'To do', stagesDone: (d, n) => `${d} of ${n} stages done`, viewLoco: 'View locomotive',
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
  /* The wheel arrangement as a small diagram, engine facing left: 4-8-4 is two small axles, four driving axles, two small */
  const wheels = l => {
    const g = String(l.wheels || '').split('-').map(n => Math.round((parseInt(n, 10) || 0) / 2));
    if (g.length < 3) return '';
    let x = 1, out = '';
    g.forEach((n, i) => {
      const drv = i > 0 && i < g.length - 1, r = drv ? 5.5 : 3;
      if (i && n) x += 4;
      for (let k = 0; k < n; k++) { out += drv ? `<circle cx="${x + r}" cy="${13 - r}" r="${r}" fill="currentColor"/>` : `<circle cx="${x + r}" cy="${13 - r}" r="${r - .6}" fill="none" stroke="currentColor" stroke-width="1.2"/>`; x += r * 2 + 1.5; }
    });
    const w = Math.ceil(x);
    return `<svg class="wheels" viewBox="0 0 ${w} 16" width="${w}" height="16" aria-hidden="true">${out}<path d="M0 14.5h${w}" stroke="currentColor" stroke-opacity=".5"/></svg>`;
  };
  const icon = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const chevron = icon('<path d="m9 18 6-6-6-6"/>');
  const state = l => l.template || l.status === 'preparing' ? `<span class="state"><i class="dot wip"></i>${l.template ? UI.template : UI.preparing}</span>` : '';
  const builds = l => (l.trainz || []).map(esc).join(', ');
  const downloads = l => safeUrl(l.link) ? `<span data-dl-row hidden><span data-dl="${esc(l.id)}"></span> ${UI.downloads.toLowerCase()}</span>` : '';
  const cover = l => { const src = safeImg((l.images || [])[0]); return src ? `<img src="${esc(src)}" alt="" loading="lazy">` : art(l); };
  const meta = l => `<p class="meta">${wheels(l)}<span>${esc(l.wheels)}</span><span>${esc(tr(l.railway))}</span></p>`;

  /* Depot card */
  const card = l => `
    <a class="card" href="${locoHref(l)}">
      <div class="art">${cover(l)}</div>
      <div class="in">
        <div><h3>${nobreak(l.name)}</h3>${meta(l)}</div>
        <p>${nobreak(tr(l.desc))}</p>
        <div class="card-foot">${state(l)}${builds(l) ? `<span>${builds(l)}</span>` : ''}${downloads(l)}</div>
      </div>
    </a>`;
  /* Compact row for the home page */
  const line = l => `<a class="line" href="${locoHref(l)}"><div class="art">${cover(l)}</div><div><h3>${nobreak(l.name)}</h3>${meta(l)}</div>${chevron}</a>`;

  const back = icon('<path d="m15 18-6-6 6-6"/>');
  function detail(l){
    if (!l) return `<a class="back" href="${home}#depot">${back}${UI.back}</a><p class="empty-note">${UI.notFound}</p>`;
    const imgs = (l.images || []).map(safeImg).filter(Boolean);
    const slides = imgs.length ? imgs.map((src, i) => `<figure class="slide"><img src="${esc(src)}" alt="${esc(l.name)}, ${UI.imageOf(i + 1, imgs.length)}" loading="${i ? 'lazy' : 'eager'}"></figure>`).join('') : `<figure class="slide art-slide">${art(l)}</figure>`;
    const link = safeUrl(l.link);
    const hash = /^[a-f0-9]{64}$/i.test(l.sha256 || '') ? l.sha256.toLowerCase() : '';
    const rows = [[UI.wheels, l.wheels], [UI.railway, tr(l.railway)], [UI.trainz, (l.trainz || []).join(', ')], [UI.kuid, l.kuid], [UI.version, l.version], [UI.released, l.released && fmtDate(l.released)], [UI.size, l.size]]
      .filter(r => r[1]).map(r => `<li class="row">${r[0]}<span class="val">${r[0] === UI.released ? r[1] : esc(r[1])}</span></li>`).join('')
      + (link ? `<li class="row" data-dl-row hidden>${UI.downloads}<span class="val" data-dl="${esc(l.id)}"></span></li>` : '')
      + `<li class="row" data-views-row hidden>${UI.views}<span class="val" data-views="${esc(l.id)}"></span></li>`;
    const deps = !Array.isArray(l.deps) ? '' : l.deps.length ? `<ul class="list">${l.deps.map(d => `<li class="row"><div class="dep"><b>${esc(d.name)}</b><code>${esc(d.kuid)}</code></div>${safeUrl(d.url) ? `<a href="${esc(safeUrl(d.url))}" rel="noopener noreferrer">↗</a>` : ''}<button class="btn tinted mini" type="button" data-copy="${esc(d.kuid)}">${UI.copy}</button></li>`).join('')}</ul><p class="foot">${UI.depsHint}</p>` : `<p class="foot">${UI.depsNone}</p>`;
    const log = (l.changelog || []).length ? `<ul class="list">${l.changelog.map(c => `<li class="row"><div><b>${esc(c.version)}</b><span class="sub">${esc(tr(c.notes))}</span></div><span class="val">${fmtDate(c.date)}</span></li>`).join('')}</ul>` : '';
    return `
      <div class="back-row"><a class="back" href="${home}#depot">${back}${UI.back}</a></div>
      <header class="d-head">
        <h1 class="large-title">${esc(l.name)}</h1>
        <p class="meta">${wheels(l)}<span>${esc(l.wheels)}</span><span>${esc(tr(l.railway))}</span>${state(l)}</p>
      </header>
      <div class="d-grid">
        <div class="d-main">
          <div class="gallery" tabindex="0" aria-label="${esc(l.name)}">
            <div class="slides">${slides}</div>
            ${imgs.length > 1 ? `<button class="gal-btn prev" type="button" aria-label="${UI.prev}">${chevron}</button><button class="gal-btn next" type="button" aria-label="${UI.next}">${chevron}</button><p class="gal-count" aria-live="polite">${UI.imageOf(1, imgs.length)}</p>` : ''}
          </div>
          <h2 class="hdr">${UI.about}</h2>
          <p class="d-desc">${nobreak(tr(l.desc))}</p>
          ${l.features ? `<p class="d-desc">${nobreak(tr(l.features))}</p>` : ''}
          ${log ? `<h2 class="hdr">${UI.changelog}</h2>${log}` : ''}
        </div>
        <aside class="d-side">
          <div class="dl">
            ${link ? `<a class="btn prominent full" href="${esc(link)}" rel="noopener noreferrer">${UI.download}</a>` : `<span class="btn tinted full off">${l.status === 'preparing' ? UI.comingSoon : UI.linkToAdd}</span>`}
            ${hash ? `<details class="hash"><summary>${UI.verify}</summary><code>${hash}</code></details>` : ''}
          </div>
          <ul class="list">${rows}</ul>
          ${deps ? `<h2 class="hdr">${UI.deps}</h2>${deps}` : ''}
          ${l.credits ? `<h2 class="hdr">${UI.credits}</h2><p class="foot">${esc(l.credits)}</p>` : ''}
          <p class="foot">${UI.licence} <a href="${home}#licence">${UI.readLicence}</a></p>
        </aside>
      </div>`;
  }

  return {esc, nobreak, safeUrl, safeImg, okId, tr, fmtDate, wheels, state, cover, locoHref, card, line, detail};
  }

  const api = {UI, create};
  if (typeof module === 'object' && module.exports) module.exports = api; else g.WorkshopRender = api;
})(typeof window === 'object' ? window : globalThis);
