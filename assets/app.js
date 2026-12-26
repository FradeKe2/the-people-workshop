{
  /* ---------- Settings ---------- */
  const CONTACT_EMAIL = 'fradekeii@gmail.com';
  const DATA = window.WORKSHOP_DATA || {locos: [], news: [], workbench: null, community: []};
  const locoEl = document.getElementById('p-loco');
  /* Pages in locos/ are already written by tools/build.mjs: data-loco says which locomotive they show */
  const OWN = (locoEl && locoEl.dataset.loco) || '';
  const ROOT = OWN ? '../../' : '';
  const IN_PAGE = !!DATA.singlePage;
  const {UI, create} = window.WorkshopRender;
  const {esc, nobreak, safeUrl, safeImg, okId, tr, fmtDate, wheels, state, locoHref, card, line, detail} =
    create({root: ROOT, home: OWN ? ROOT : '', inPage: IN_PAGE});

  const LOCOS = (DATA.locos || []).filter(l => okId(l.id));
  /* ---------- Depot cards ---------- */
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
  const COUNTER = (() => { try { const u = new URL(DATA.counterApi || ''); return u.protocol === 'https:' ? u.origin : ''; } catch { return ''; } })();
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
    newsEl.innerHTML = items.map(n => `<li class="news-row"><span class="news-date">${fmtDate(n.date)}</span><div><b>${nobreak(tr(n.title))}</b><p class="sub">${nobreak(tr(n.text))}</p></div></li>`).join('');
    if (!items.length) newsEl.closest('.group').hidden = true;
  }
  /* Hero feature: latest published locomotive with an image, else the first one with an image */
  const withImg = LOCOS.filter(l => safeImg((l.images || [])[0]));
  const featured = withImg.find(l => !l.template && l.status !== 'preparing') || withImg[0];
  const heroEl = document.getElementById('hero-feature');
  if (heroEl && featured) {
    heroEl.href = locoHref(featured);
    heroEl.innerHTML = `<img src="${esc(safeImg(featured.images[0]))}" alt="${esc(featured.name)}" width="1600" height="824"><span class="caption"><b>${esc(featured.name)}</b>${wheels(featured)}<span>${esc(featured.wheels)}</span><span>${esc(tr(featured.railway))}</span>${state(featured)}</span>`;
  } else if (heroEl) heroEl.hidden = true;

  /* Latest creations, besides the featured one */
  const latestEl = document.getElementById('latest');
  if (latestEl) {
    const rest = LOCOS.filter(l => l !== featured && !l.template).slice(0, 3);
    if (rest.length) { latestEl.hidden = false; document.getElementById('latest-cards').innerHTML = rest.map(line).join(''); }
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
      const pic = loco && safeImg((loco.images || [])[0]);
      return `<article class="wb">
        ${pic ? `<div class="wb-pic"><img src="${esc(pic)}" alt="${esc(p.name)}" loading="lazy"></div>` : ''}
        <div class="wb-in">
          <h3>${esc(p.name)}</h3>
          ${loco ? `<p class="meta">${wheels(loco)}<span>${esc(loco.wheels)}</span><span>${esc(tr(loco.railway))}</span></p>` : ''}
          <ol class="stages">${st.map(x => `<li class="stage ${x.status}"><i class="dot"></i><span>${esc(tr(x.name))}</span><span>${UI[x.status]}</span></li>`).join('')}</ol>
          <p class="wb-foot"><span>${p.note ? esc(tr(p.note)) : UI.stagesDone(done, st.length)}</span>${loco ? `<a href="${locoHref(loco)}">${UI.viewLoco}</a>` : ''}</p>
        </div>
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
  function openLoco(){
    wireGallery(locoEl);
    fillDownloads(locoEl);
  }
  function route(){
    let h = location.hash.slice(1), page = h, deep = null;
    if (h.startsWith('loco-') && locoEl) {
      page = 'loco';
      const lc = LOCOS.find(l => l.id === h.slice(5));
      /* Old addresses (#loco-np-z-8) lead to the locomotive's own page */
      if (lc && !IN_PAGE) { location.replace(locoHref(lc)); return; }
      locoEl.innerHTML = detail(lc);
      openLoco();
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
    const navT = document.getElementById('nav-title');
    if (navT) { const lc = page === 'loco' && LOCOS.find(l => l.id === h.slice(5)); navT.textContent = lc ? lc.name : (UI.nav[page] || UI.nav.home); }
    window.scrollTo(0, 0);
    if (deep) setTimeout(() => {
      const d = deep.querySelector('details'); if (d) d.open = true;
      const bar = document.querySelector('.navbar'), off = (bar && bar.offsetHeight) || 0; /* 0 on desktop */
      window.scrollTo(0, deep.getBoundingClientRect().top + window.scrollY - off - 56);
    }, 60);
    const sec = document.getElementById('p-' + page);
    sec.classList.remove('page-in'); void sec.offsetWidth; sec.classList.add('page-in');
  }

  if (OWN) {
    const l = LOCOS.find(x => x.id === OWN);
    openLoco();
    /* Coming back with the browser's Back button is not a new visit */
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (l && !l.template && l.status !== 'preparing' && !(nav && nav.type === 'back_forward')) countView('loco-' + l.id);
  } else {
    window.addEventListener('hashchange', route);
    route();
  }

  /* Links that open a legal section, and copy buttons */
  document.addEventListener('click', async e => {
    const c = e.target.closest('[data-copy]');
    if (c) {
      const label = c.dataset.label || UI.copy, doneLabel = c.dataset.done || UI.copied;
      try { await navigator.clipboard.writeText(c.dataset.copy); c.textContent = doneLabel; setTimeout(() => { c.textContent = label; }, 1800); }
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
