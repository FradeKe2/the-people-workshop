{
  document.documentElement.classList.add('js');

  /* ---------- Settings ---------- */
  const CONTACT_EMAIL = 'fradekeii@gmail.com';
  const DATA = window.WORKSHOP_DATA || {locos: [], news: [], workbench: null, community: []};
  const LANG = document.documentElement.lang === 'fr' ? 'fr' : 'en';
  const ROOT = LANG === 'fr' ? '../' : '';

  const UI = {
    en: {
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
    },
    fr: {
      template: 'Modèle', preparing: 'En préparation', available: 'Disponible',
      comingSoon: 'Bientôt disponible', linkToAdd: 'Lien à ajouter', viewDetails: 'Voir la fiche',
      count: n => n + (n > 1 ? ' locomotives' : ' locomotive'),
      none: "Aucune locomotive publiée pour l'instant. La fiche ci-dessous est un modèle.",
      wheels: "Disposition d'essieux", railway: 'Compagnie', kuid: 'KUID', trainz: 'Compatibilité',
      version: 'Version', released: 'Publiée le', size: 'Taille du fichier', download: 'Télécharger',
      verify: 'Vérifier votre téléchargement (SHA-256)', deps: 'Dépendances', depsNone: 'Aucune dépendance.',
      depsHint: 'Recherchez ces KUID dans le Content Manager ou sur le Download Station.',
      changelog: 'Historique des versions', credits: 'Crédits', back: 'Dépôt', copy: 'Copier', copied: 'Copié',
      prev: 'Image précédente', next: 'Image suivante', imageOf: (i, n) => `Image ${i} sur ${n}`,
      notFound: "Cette locomotive est introuvable.", about: 'Description',
      licence: "Gratuit pour un usage personnel dans Trainz. Ne pas republier, vendre ni s'approprier.", readLicence: 'Lire la licence',
      copyMsg: 'Copier le message', msgCopied: 'Message copié', selectText: 'Sélectionnez le texte pour le copier',
      openMail: 'Ouvrir ma messagerie', to: 'Destinataire : ', noMail: "L'adresse de l'atelier n'est pas encore renseignée.", subject: 'Objet : ',
      done: 'Terminé', wip: 'En cours', todo: 'À faire', stagesDone: (d, n) => `${d} étape${d > 1 ? 's' : ''} sur ${n} terminée${d > 1 ? 's' : ''}`, viewLoco: 'Voir la locomotive',
      nav: {home: 'The People Workshop', depot: 'Dépôt', contact: 'Contact et mentions'}
    }
  }[LANG];

  /* ---------- Safety helpers ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  /* Only https links are rendered, so a bad entry can never become a javascript: link */
  const safeUrl = u => { try { const x = new URL(u, location.href); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
  /* Images must be the site's own files under assets/ */
  const safeImg = p => typeof p === 'string' && /^assets\/[\w\-/]+\.(jpe?g|png|webp)$/i.test(p) && !p.includes('..') ? ROOT + p : '';
  /* Keep tokens such as Z-6 or P38-0001 on one line */
  const nobreak = s => String(s ?? '').split(' ').map(w => w.includes('-') ? `<span class="nw">${esc(w)}</span>` : esc(w)).join(' ');
  const okId = id => typeof id === 'string' && /^[a-z0-9-]+$/.test(id);
  const tr = v => v && typeof v === 'object' ? (v[LANG] || v.en || '') : (v || '');
  const fmtDate = d => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); if (!m) return esc(d);
    return new Intl.DateTimeFormat(LANG === 'fr' ? 'fr-FR' : 'en-GB', {day: 'numeric', month: 'long', year: 'numeric'}).format(new Date(+m[1], m[2] - 1, +m[3]));
  };

  const LOCOS = (DATA.locos || []).filter(l => okId(l.id));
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

  /* ---------- Depot cards ---------- */
  const card = l => `
    <a class="card" href="#loco-${l.id}">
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
  const cardsEl = document.getElementById('cards');
  if (cardsEl) {
    cardsEl.innerHTML = LOCOS.map(card).join('');
    const published = LOCOS.filter(l => !l.template).length;
    document.getElementById('count').textContent = published ? UI.count(published) : UI.none;
  }

  /* ---------- Download counts, read from GitHub's public API (no cookie, no credentials) ---------- */
  const DL = {};
  function fillDownloads(root){
    root.querySelectorAll('[data-dl]').forEach(b => {
      const n = DL[b.dataset.dl]; if (typeof n !== 'number') return;
      b.textContent = n.toLocaleString('en-GB');
      const row = b.closest('[data-dl-row]'); if (row) row.hidden = false;
    });
  }
  (() => {
    const RE = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/releases\/download\//;
    const byUrl = {}; let repo = '';
    LOCOS.forEach(l => { const u = safeUrl(l.link), m = RE.exec(u); if (m) { byUrl[u] = l.id; repo = repo || m[1] + '/' + m[2]; } });
    if (!repo || !window.fetch) return;
    fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, {credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-cache', headers: {Accept: 'application/vnd.github+json'}})
      .then(r => r.ok ? r.json() : [])
      .then(list => {
        (Array.isArray(list) ? list : []).forEach(rel => (rel.assets || []).forEach(a => {
          const id = byUrl[a.browser_download_url];
          if (id && Number.isInteger(a.download_count)) DL[id] = (DL[id] || 0) + a.download_count;
        }));
        fillDownloads(document);
      })
      .catch(() => {});
  })();

  /* ---------- Visit counter: the Workshop's own server adds 1 to a page's daily total. Nothing about the visitor is sent. ---------- */
  const COUNTER = (() => { try { const u = new URL(DATA.reviewsApi || ''); return u.protocol === 'https:' ? u.origin : ''; } catch { return ''; } })();
  const counted = new Set(), VIEWS = {};
  function fillViews(root){
    root.querySelectorAll('[data-views]').forEach(b => {
      const n = VIEWS[b.dataset.views]; if (typeof n !== 'number') return;
      b.textContent = n.toLocaleString('en-GB'); const row = b.closest('[data-views-row]'); if (row) row.hidden = false;
    });
  }
  function countView(key){
    if (!COUNTER || !window.fetch || counted.has(key)) { fillViews(document); return; }
    counted.add(key);
    fetch(COUNTER + '/api/views', {method: 'POST', mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({page: key})})
      .then(r => r.ok ? r.json() : {})
      .then(d => { if (key.startsWith('loco-') && Number.isInteger(d.views)) { VIEWS[key.slice(5)] = d.views; fillViews(document); } })
      .catch(() => {});
  }

  /* ---------- Locomotive page ---------- */
  function detail(l){
    if (!l) return `<a class="btn plain back" href="#depot">‹ ${UI.back}</a><p class="empty-note">${UI.notFound}</p>`;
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
      <a class="btn plain back" href="#depot">‹ ${UI.back}</a>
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
          <p class="foot pad-b">${UI.licence} <a href="#licence">${UI.readLicence}</a></p>
        </aside>
      </div>
      ${window.WorkshopReviews && window.WorkshopReviews.enabled && !l.template && l.status !== 'preparing' ? '<section class="reviews" data-reviews></section>' : ''}`;
  }

  function wireGallery(root){
    const g = root.querySelector('.gallery'); if (!g) return;
    const track = g.querySelector('.slides'), slides = [...track.children], count = g.querySelector('.gal-count');
    const index = () => Math.round(track.scrollLeft / track.clientWidth);
    const go = i => { const n = Math.max(0, Math.min(slides.length - 1, i)); slides[n].scrollIntoView({behavior: 'smooth', block: 'nearest', inline: 'start'}); };
    g.querySelector('.prev')?.addEventListener('click', () => go(index() - 1));
    g.querySelector('.next')?.addEventListener('click', () => go(index() + 1));
    g.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); go(index() - 1); } if (e.key === 'ArrowRight') { e.preventDefault(); go(index() + 1); } });
    if (count) track.addEventListener('scroll', () => { count.textContent = UI.imageOf(index() + 1, slides.length); }, {passive: true});
  }

  /* ---------- Home: news, workbench, community ---------- */
  const newsEl = document.getElementById('news');
  if (newsEl) {
    const items = [...(DATA.news || [])].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 3);
    newsEl.innerHTML = items.map(n => `<li class="row news-row"><div><span class="news-date">${fmtDate(n.date)}</span><b>${esc(tr(n.title))}</b><span class="sub">${esc(tr(n.text))}</span></div></li>`).join('');
    if (!items.length) newsEl.closest('.group').hidden = true;
  }
  /* Hero feature: latest published locomotive with an image, else the first one with an image */
  const withImg = LOCOS.filter(l => safeImg((l.images || [])[0]));
  const featured = withImg.find(l => !l.template && l.status !== 'preparing') || withImg[0];
  const heroEl = document.getElementById('hero-feature');
  if (heroEl && featured) {
    heroEl.href = '#loco-' + featured.id;
    heroEl.innerHTML = `<span class="frame"><img src="${esc(safeImg(featured.images[0]))}" alt="${esc(featured.name)}" width="1280" height="720"></span><span class="caption"><span class="plate">${esc(featured.name)}</span><span class="cap-sub">${esc(featured.wheels)} · ${esc(tr(featured.railway))}</span>${pillIfNotAvailable(featured)}</span>`;
  } else if (heroEl) heroEl.hidden = true;

  /* Latest creations, besides the featured one */
  const latestEl = document.getElementById('latest');
  if (latestEl) {
    const rest = LOCOS.filter(l => l !== featured && !l.template).slice(0, 3);
    if (rest.length) { latestEl.hidden = false; document.getElementById('latest-cards').innerHTML = rest.map(card).join(''); }
  }

  /* Workbench dashboard: real stages for each project */
  const wbEl = document.getElementById('workbench');
  if (wbEl) {
    const projects = ((DATA.workbench || {}).projects || []).filter(p => (p.stages || []).length);
    if (!projects.length) wbEl.hidden = true;
    else wbEl.hidden = false, document.getElementById('wb-projects').innerHTML = projects.map(p => {
      const st = p.stages.filter(x => ['done', 'wip', 'todo'].includes(x.status));
      const done = st.filter(x => x.status === 'done').length;
      const loco = okId(p.loco) && LOCOS.find(l => l.id === p.loco);
      return `<article class="wb bp">
        <header class="wb-head">
          <span class="plate">${esc(p.name)}</span>
          ${loco ? `<span class="cap-sub">${esc(loco.wheels)} · ${esc(tr(loco.railway))}</span>` : ''}
          <span class="wb-sum">${UI.stagesDone(done, st.length)}</span>
        </header>
        <ol class="stages">${st.map(x => `<li class="stage ${x.status}"><span class="stage-name">${esc(tr(x.name))}</span><span class="pill ${x.status === 'done' ? 'ok' : x.status === 'wip' ? 'wip' : ''}"><i></i>${UI[x.status]}</span></li>`).join('')}</ol>
        <footer class="wb-foot">${p.note ? `<span class="foot">${esc(tr(p.note))}</span>` : '<span></span>'}${loco ? `<a class="more" href="#loco-${loco.id}">${UI.viewLoco}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></a>` : ''}</footer>
      </article>`;
    }).join('');
  }
  const comEl = document.getElementById('community');
  if (comEl) {
    const links = (DATA.community || []).filter(c => safeUrl(c.url));
    if (!links.length) comEl.hidden = true;
    else comEl.hidden = false, comEl.querySelector('ul').innerHTML = links.map(c => `<li class="row"><a class="row-link" href="${esc(safeUrl(c.url))}" rel="noopener noreferrer"><b>${esc(tr(c.name))}</b><span class="sub">${esc(tr(c.text))}</span></a></li>`).join('');
  }

  /* ---------- Navigation ---------- */
  const PAGES = ['home', 'depot', 'contact'];
  const locoEl = document.getElementById('p-loco');
  function route(){
    let h = location.hash.slice(1), page = h, deep = null;
    if (h.startsWith('loco-') && locoEl) {
      page = 'loco';
      const lc = LOCOS.find(l => l.id === h.slice(5));
      locoEl.innerHTML = detail(lc);
      wireGallery(locoEl);
      if (lc && lc.status !== 'preparing' && window.WorkshopReviews) window.WorkshopReviews.mount(locoEl, lc.id);
      fillDownloads(locoEl);
    } else if (!PAGES.includes(h)) {
      const target = h && /^[a-z0-9-]+$/.test(h) && document.getElementById(h);
      const sec = target && target.closest('[data-page]');
      if (sec && sec.id.startsWith('p-') && PAGES.includes(sec.id.slice(2))) { page = sec.id.slice(2); deep = target; }
      else { h = page = 'home'; }
    }
    [...PAGES, 'loco'].forEach(p => { const el = document.getElementById('p-' + p); if (el) el.hidden = p !== page; });
    const lcOk = page === 'loco' && LOCOS.some(l => l.id === h.slice(5) && !l.template && l.status !== 'preparing');
    if (page !== 'loco' || lcOk) countView(page === 'loco' ? h : page);
    const nav = page === 'loco' ? 'depot' : page;
    document.querySelectorAll('.tab, .side-item').forEach(a => {
      if (a.getAttribute('href') === '#' + nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('.lang-switch').forEach(a => { a.href = a.dataset.base + '#' + h; });
    const navT = document.getElementById('nav-title');
    if (navT) { const lc = page === 'loco' && LOCOS.find(l => l.id === h.slice(5)); navT.textContent = lc ? lc.name : (UI.nav[page] || UI.nav.home); }
    window.scrollTo(0, 0);
    if (deep) setTimeout(() => {
      const d = deep.querySelector('details'); if (d) d.open = true;
      const r = deep.closest('.reveal'); if (r) { r.style.transition = 'none'; r.classList.add('in'); }
      const bar = document.querySelector('.navbar'), off = (bar && bar.offsetHeight) || 0;
      window.scrollTo(0, deep.getBoundingClientRect().top + window.scrollY - off - 56);
    }, 60);
    const sec = document.getElementById('p-' + page);
    sec.classList.remove('page-in'); void sec.offsetWidth; sec.classList.add('page-in');
  }
  window.addEventListener('hashchange', route);

  /* Hero intro plays once per visit */
  const hero = document.querySelector('.hero');
  if (hero) { hero.classList.add('intro'); setTimeout(() => hero.classList.remove('intro'), 1800); }

  /* Sections fade in once, the first time they come into view */
  const targets = document.querySelectorAll('#p-home .group, #p-depot .cards, #p-depot .faq, #p-depot .notice, #p-contact .contact-top, .legal-all');
  targets.forEach(el => el.classList.add('reveal'));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, {rootMargin: '0px 0px -8% 0px'});
    targets.forEach(el => io.observe(el));
  } else targets.forEach(el => el.classList.add('in'));

  route();

  /* Links that open a legal section, and copy buttons */
  document.addEventListener('click', async e => {
    const c = e.target.closest('[data-copy]');
    if (c) {
      const label = c.dataset.label || UI.copy, doneLabel = c.dataset.done || UI.copied;
      try { await navigator.clipboard.writeText(c.dataset.copy); c.textContent = doneLabel; c.classList.remove('copied'); void c.offsetWidth; c.classList.add('copied'); setTimeout(() => { c.textContent = label; }, 1800); }
      catch { c.textContent = c.dataset.copy; }
      return;
    }
  });

  /* ---------- Contact ---------- */
  const mailText = document.getElementById('mail-text'), mailLink = document.getElementById('mail-link');
  if (CONTACT_EMAIL) {
    if (mailText) mailText.textContent = CONTACT_EMAIL;
    if (mailLink) mailLink.href = `mailto:${encodeURIComponent(CONTACT_EMAIL).replace('%40', '@')}?subject=${encodeURIComponent('[The People Workshop] ')}`;
  }

  document.querySelectorAll('.yr').forEach(n => { n.textContent = new Date().getFullYear(); });
}
