{
  document.documentElement.classList.add('js');
  /* ---------- Settings ---------- */
  const CONTACT_EMAIL = 'fradekeii@gmail.com';

  /* ---------- Steam locomotives in the Depot ----------
     name   : locomotive name
     wheels : wheel arrangement, e.g. 4-6-2
     railway: railway company
     desc   : short description
     status : available | preparing
     link   : URL of the .cdp file (leave empty until it is online)
     credits: optional, name any other author whose work is included
     sha256 : optional, SHA-256 checksum of the .cdp file, so people can check their download
     template: true only for the placeholder card; delete that line once a real locomotive is added */
  const LOCOS = [
    {name:'Locomotive Name', wheels:'4-6-2', railway:'Railway Company', desc:"A short description of the locomotive: its era, its features and what is animated.", status:'available', link:'', credits:'', sha256:'', template:true}
  ];

  /* Only https links are ever rendered, so a bad entry can never become a javascript: link */
  const safeUrl = u => { try { const x = new URL(u, location.href); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const wheels = xs => xs.map(x => `<circle cx="${x}" cy="88" r="10" fill="#161312" stroke="#6a615b" stroke-width="3"/>`).join('');
  const art = `<svg viewBox="0 0 240 110" aria-hidden="true"><rect y="98" width="240" height="4" fill="#5a534f"/><g fill="#342e2b"><rect x="40" y="46" width="124" height="34" rx="4"/><rect x="52" y="26" width="12" height="22"/><rect x="48" y="22" width="20" height="6"/><path d="M98 46q0-14 14-14t14 14z"/><rect x="160" y="26" width="44" height="54" rx="3"/><rect x="170" y="36" width="18" height="16" fill="#c1121f"/><path d="M18 96l24-16v16z"/>${wheels([46,82,110,138,166,196])}</g></svg>`;

  const card = l => `
    <article class="card">
      <div class="art">${art}</div>
      <div class="in">
        <h3>${esc(l.name)}</h3>
        <ul class="specs">
          <li><span>Wheel arrangement</span><b>${esc(l.wheels)}</b></li>
          <li><span>Railway</span><b>${esc(l.railway)}</b></li>
        </ul>
        <p>${esc(l.desc)}</p>
        ${l.credits ? `<div class="foot mt8">Credits: ${esc(l.credits)}</div>` : ''}
        ${/^[a-f0-9]{64}$/i.test(l.sha256 || '') ? `<details class="hash"><summary>Verify your download (SHA-256)</summary><code>${esc(l.sha256.toLowerCase())}</code></details>` : ''}
        <div class="bar">
          ${l.template ? '<span class="pill"><i></i>Template</span>' : l.status === 'preparing' ? '<span class="pill wip"><i></i>In Preparation</span>' : '<span class="pill ok"><i></i>Available</span>'}
          ${safeUrl(l.link) ? `<a class="btn tinted get" href="${esc(safeUrl(l.link))}" rel="noopener noreferrer" aria-label="Download ${esc(l.name)}">Download</a>` : `<span class="foot">${l.status === 'preparing' ? 'Coming soon' : 'Link to be added'}</span>`}
        </div>
      </div>
    </article>`;
  document.getElementById('cards').innerHTML = LOCOS.map(card).join('');
  const published = LOCOS.filter(l => !l.template).length;
  document.getElementById('count').textContent = published ? published + (published > 1 ? ' locomotives' : ' locomotive') : 'No locomotives published yet. The card below is a template.';

  /* ---------- Navigation ---------- */
  const PAGES = ['home','depot','contact'];
  function route(){
    let h = location.hash.slice(1);
    if (!PAGES.includes(h)) h = 'home';
    PAGES.forEach(p => { document.getElementById('p-'+p).hidden = p !== h; });
    document.querySelectorAll('.tab, .side-item').forEach(a => {
      if (a.getAttribute('href') === '#'+h) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
    });
    window.scrollTo(0,0);
    const sec = document.getElementById('p-'+h);
    sec.classList.remove('page-in'); void sec.offsetWidth; sec.classList.add('page-in');
  }
  window.addEventListener('hashchange', route);

  /* Hero intro plays once per visit */
  const hero = document.querySelector('.hero');
  if (hero) { hero.classList.add('intro'); setTimeout(() => hero.classList.remove('intro'), 1800); }

  /* Sections fade in once, the first time they come into view */
  const targets = document.querySelectorAll('#p-home .group, #p-depot .cards, #p-depot .notice, .legal');
  targets.forEach(el => el.classList.add('reveal'));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, {rootMargin:'0px 0px -8% 0px'});
    targets.forEach(el => io.observe(el));
  } else targets.forEach(el => el.classList.add('in'));

  route();

  /* Links that open a legal section */
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-to]'); if (!a) return;
    const target = document.getElementById(a.dataset.to); if (!target) return;
    setTimeout(() => {
      const d = target.querySelector('details'); if (d) d.open = true;
      target.scrollIntoView({block:'start'});
    }, 120);
  });

  /* ---------- Contact ---------- */
  if (CONTACT_EMAIL) document.getElementById('mail-text').textContent = CONTACT_EMAIL;
  document.getElementById('form').addEventListener('submit', e => {
    e.preventDefault();
    const v = id => document.getElementById(id).value.trim();
    const subject = '[The People Workshop] ' + v('f-subject');
    const body = `${v('f-msg')}\n\n— ${v('f-name')} (${v('f-mail')})`;
    const text = `Subject: ${subject}\n\n${body}`;
    document.getElementById('out-text').textContent = text;
    const bar = document.getElementById('out-bar');
    bar.innerHTML = '';
    const copy = document.createElement('button');
    copy.className = 'btn tinted'; copy.type = 'button'; copy.textContent = 'Copy Message';
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); copy.textContent = 'Message Copied'; copy.classList.remove('copied'); void copy.offsetWidth; copy.classList.add('copied'); }
      catch { copy.textContent = 'Select the text to copy it'; }
    });
    bar.append(copy);
    const info = document.createElement('span');
    info.className = 'foot';
    if (CONTACT_EMAIL) {
      const a = document.createElement('a');
      a.className = 'btn plain';
      a.href = `mailto:${encodeURIComponent(CONTACT_EMAIL).replace('%40','@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      a.textContent = 'Open Email App';
      bar.append(a);
      info.textContent = 'To: ' + CONTACT_EMAIL;
    } else {
      info.textContent = "The Workshop's email address has not been added yet.";
    }
    bar.append(info);
    document.getElementById('out').hidden = false;
  });

  document.querySelectorAll('.yr').forEach(n => { n.textContent = new Date().getFullYear(); });
}
