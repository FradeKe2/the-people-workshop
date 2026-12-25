/* The People Workshop: how a locomotive's card and page are drawn.
   Shared by the site (app.js) and by tools/build.mjs, which writes the pages in locos/. */
(g => {
  'use strict';
  const UI = {
    template: 'Template', preparing: 'In Preparation', available: 'Available',
    comingSoon: 'Coming soon', linkToAdd: 'Link to be added', viewDetails: 'View Details',
    count: n => n + (n > 1 ? ' locomotives' : ' locomotive'),
    none: 'No locomotives published yet. The card below is a template.',
    wheels: 'Wheel arrangement', railway: 'Railway', kuid: 'KUID', trainz: 'Compatibility',
    version: 'Version', released: 'Released', size: 'File size', download: 'Download', downloads: 'Downloads', views: 'Views',
    verify: 'Verify your download (SHA-256)', deps: 'Dependencies', depsNone: 'No dependencies.',
    depsHint: 'Search these KUIDs in Content Manager or on the Download Station.',
    changelog: 'Version History', credits: 'Credits', back: 'Depot', copy: 'Copy', copied: 'Copied',
    prev: 'Previous image', next: 'Next image', imageOf: (i, n) => `Image ${i} of ${n}`,
    notFound: 'This locomotive could not be found.', about: 'About',
    licence: 'Free for personal use in Trainz. Do not re-upload, sell or claim as your own.', readLicence: 'Read the licence',
    copyMsg: 'Copy Message', msgCopied: 'Message Copied', selectText: 'Select the text to copy it',
    openMail: 'Open Email App', to: 'To: ', noMail: "The Workshop's email address has not been added yet.", subject: 'Subject: ',
    done: 'Done', wip: 'In progress', todo: 'To do', stagesDone: (d, n) => `${d} of ${n} stages done`, viewLoco: 'View locomotive',
    nav: {home: 'The People Workshop', depot: 'Depot', contact: 'Contact & Legal'}
  };

  /* root: path to the site's folder ('' or '../../'); home: address of the main page;
     inPage: open locomotives inside the main page (#loco-id) instead of on their own page */
  function create({root = '', home = '', inPage = false, reviews = false} = {}) {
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
    const wheels = axles.map((a, i) => { if (i) x += a.gap ? 7 : 2.5; const cx = x + a.r; x += a.r * 2; return `<circle cx="${cx.toFixed(1)}" cy="${98 - a.r}" r="${a.r}" fill="#161312" stroke="#6a615b" stroke-width="2.5"/>`; }).join('');
    const left = Math.max(10, 120 - span / 2 - 8), right = Math.min(230, 120 + span / 2 + 6), len = right - left;
    return `<svg viewBox="0 0 240 110" aria-hidden="true"><rect y="98" width="240" height="4" fill="#5a534f"/><g fill="#342e2b"><rect x="${left + 10}" y="46" width="${len * 0.66}" height="30" rx="4"/><rect x="${left + 18}" y="28" width="10" height="20"/><rect x="${left + 15}" y="24" width="16" height="5"/><path d="M${left + len * 0.36} 46q0-12 12-12t12 12z"/><rect x="${left + 10 + len * 0.62}" y="26" width="${len * 0.2}" height="52" rx="3"/><rect x="${left + 14 + len * 0.62}" y="34" width="${len * 0.09}" height="14" fill="#c1121f"/><rect x="${left + 4}" y="74" width="${len - 4}" height="6" fill="#2a2523"/>${wheels}</g></svg>`;
  };
  const pillIfNotAvailable = l => (l.template || l.status === 'preparing') ? pill(l) : '';
  const pill = l => l.template ? `<span class="pill"><i></i>${UI.template}</span>` : l.status === 'preparing' ? `<span class="pill wip"><i></i>${UI.preparing}</span>` : `<span class="pill ok"><i></i>${UI.available}</span>`;
  const badges = l => (l.trainz || []).length ? `<span class="badges">${l.trainz.map(t => `<span class="badge">${esc(t)}</span>`).join('')}</span>` : '';
  const cover = l => { const src = safeImg((l.images || [])[0]); return src ? `<img src="${esc(src)}" alt="" loading="lazy">` : art(l); };

  const card = l => `
    <a class="card" href="${locoHref(l)}">
      <div class="art">${cover(l)}</div>
      <div class="in">
        <div class="title-row"><h3 class="serial">${nobreak(l.name)}</h3><span class="more" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>
        ${badges(l)}
        <ul class="specs">
          <li><span>${UI.wheels}</span><b>${esc(l.wheels)}</b></li>
          <li><span>${UI.railway}</span><b>${esc(tr(l.railway))}</b></li>
          ${safeUrl(l.link) ? `<li data-dl-row hidden><span>${UI.downloads}</span><b data-dl="${esc(l.id)}"></b></li>` : ''}
        </ul>
        <p>${esc(tr(l.desc))}</p>
        ${pillIfNotAvailable(l) ? `<div class="bar">${pillIfNotAvailable(l)}</div>` : ''}
      </div>
    </a>`;

  function detail(l){
    if (!l) return `<a class="btn plain back" href="${home}#depot">‹ ${UI.back}</a><p class="empty-note">${UI.notFound}</p>`;
    const imgs = (l.images || []).map(safeImg).filter(Boolean);
    const slides = imgs.length ? imgs.map((src, i) => `<figure class="slide"><img src="${esc(src)}" alt="${esc(l.name)}, ${UI.imageOf(i + 1, imgs.length)}" loading="${i ? 'lazy' : 'eager'}"></figure>`).join('') : `<figure class="slide art-slide">${art(l)}</figure>`;
    const link = safeUrl(l.link);
    const hash = /^[a-f0-9]{64}$/i.test(l.sha256 || '') ? l.sha256.toLowerCase() : '';
    const rows = [[UI.kuid, l.kuid], [UI.wheels, l.wheels], [UI.railway, tr(l.railway)], [UI.version, l.version], [UI.released, l.released && fmtDate(l.released)], [UI.size, l.size]]
      .filter(r => r[1]).map(r => `<li class="row">${r[0]}<span class="val">${r[0] === UI.released ? r[1] : esc(r[1])}</span></li>`).join('')
      + (link ? `<li class="row" data-dl-row hidden>${UI.downloads}<span class="val" data-dl="${esc(l.id)}"></span></li>` : '')
      + `<li class="row" data-views-row hidden>${UI.views}<span class="val" data-views="${esc(l.id)}"></span></li>`;
    const deps = !Array.isArray(l.deps) ? '' : l.deps.length ? `<ul class="list">${l.deps.map(d => `<li class="row"><div class="dep"><b>${esc(d.name)}</b><code>${esc(d.kuid)}</code></div>${safeUrl(d.url) ? `<a class="btn plain" href="${esc(safeUrl(d.url))}" rel="noopener noreferrer">↗</a>` : ''}<button class="btn tinted mini" type="button" data-copy="${esc(d.kuid)}">${UI.copy}</button></li>`).join('')}</ul><p class="foot pad-b">${UI.depsHint}</p>` : `<p class="foot pad-b">${UI.depsNone}</p>`;
    const log = (l.changelog || []).length ? `<ul class="list">${l.changelog.map(c => `<li class="row"><div><b>${esc(c.version)}</b><span class="sub">${esc(tr(c.notes))}</span></div><span class="val">${fmtDate(c.date)}</span></li>`).join('')}</ul>` : '';
    return `
      <a class="btn plain back" href="${home}#depot">‹ ${UI.back}</a>
      <header class="d-head">
        <h1 class="large-title">${esc(l.name)}</h1>
        <p class="sub">${esc(tr(l.railway))} · ${esc(l.wheels)}</p>
        ${pillIfNotAvailable(l) ? `<div class="d-pill">${pillIfNotAvailable(l)}</div>` : ''}
      </header>
      <div class="d-grid">
        <div class="d-main">
          <div class="gallery" tabindex="0" aria-label="${esc(l.name)}">
            <div class="slides">${slides}</div>
            ${imgs.length > 1 ? `<button class="gal-btn prev" type="button" aria-label="${UI.prev}">‹</button><button class="gal-btn next" type="button" aria-label="${UI.next}">›</button><p class="gal-count" aria-live="polite">${UI.imageOf(1, imgs.length)}</p>` : ''}
          </div>
          <h2 class="hdr">${UI.about}</h2>
          <p class="d-desc">${esc(tr(l.desc))}</p>
          ${l.features ? `<p class="d-desc mt8">${esc(tr(l.features))}</p>` : ''}
          ${log ? `<h2 class="hdr">${UI.changelog}</h2>${log}` : ''}
        </div>
        <aside class="d-side">
          <div class="dl-card">
            ${link ? `<a class="btn prominent full" href="${esc(link)}" rel="noopener noreferrer">${UI.download}</a>` : `<span class="btn tinted full off">${l.status === 'preparing' ? UI.comingSoon : UI.linkToAdd}</span>`}
            ${(l.trainz || []).length ? `<p class="foot center mt8">${UI.trainz}</p><div class="center">${badges(l)}</div>` : ''}
            ${hash ? `<details class="hash"><summary>${UI.verify}</summary><code>${hash}</code></details>` : ''}
          </div>
          <ul class="list">${rows}</ul>
          ${deps ? `<h2 class="hdr">${UI.deps}</h2>${deps}` : ''}
          ${l.credits ? `<h2 class="hdr">${UI.credits}</h2><p class="foot pad-b">${esc(l.credits)}</p>` : ''}
          <p class="foot pad-b">${UI.licence} <a href="${home}#licence">${UI.readLicence}</a></p>
        </aside>
      </div>
      ${reviews && !l.template && l.status !== 'preparing' ? '<section class="reviews" data-reviews></section>' : ''}`;
  }

  return {esc, safeUrl, safeImg, okId, tr, fmtDate, pillIfNotAvailable, locoHref, art, card, detail};
  }

  const api = {UI, create};
  if (typeof module === 'object' && module.exports) module.exports = api; else g.WorkshopRender = api;
})(typeof window === 'object' ? window : globalThis);
