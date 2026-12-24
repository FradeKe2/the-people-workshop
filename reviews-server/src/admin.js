(() => {
  'use strict';
  let token = '', view = 'flagged';
  const $ = id => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); e.append(...kids); return e; };

  async function api(path, body) {
    const res = await fetch('/api/admin' + path, {
      method: body ? 'POST' : 'GET', cache: 'no-store', credentials: 'omit',
      headers: Object.assign({ Authorization: 'Bearer ' + token }, body ? { 'Content-Type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || String(res.status));
    return data;
  }

  $('login').addEventListener('submit', async e => {
    e.preventDefault();
    token = $('token').value.trim();
    try {
      await load();
      $('login').hidden = true; $('panel').hidden = false; $('token').value = '';
    } catch (err) {
      token = '';
      $('login-err').hidden = false;
      $('login-err').textContent = err.message === 'no-token-set' ? 'No ADMIN_TOKEN secret is set on the Worker (or it is shorter than 24 characters).' : 'Wrong token.';
    }
  });

  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
    view = b.dataset.view;
    document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    $('v-reviews').hidden = !(view === 'flagged' || view === 'all');
    $('v-words').hidden = view !== 'words';
    $('v-visits').hidden = view !== 'visits';
    $('v-test').hidden = view !== 'test';
    $('hint-flagged').hidden = view !== 'flagged';
    load().catch(showError);
  }));

  function showError(err) { alertBox(err.message === 'auth' ? 'Session expired: reload the page.' : 'Error: ' + err.message); }
  function alertBox(msg) { const p = el('p', { className: 'err', textContent: msg }); document.querySelector('main').prepend(p); setTimeout(() => p.remove(), 6000); }

  async function load() {
    if (view === 'words') return loadWords();
    if (view === 'visits') return loadVisits();
    if (view === 'test') return;
    const data = await api('/reviews?view=' + view);
    $('n-flagged').textContent = data.counts.reported || data.counts.hidden ? `(${Math.max(data.counts.reported || 0, data.counts.hidden || 0)})` : '';
    $('n-all').textContent = `(${data.counts.total || 0})`;
    const list = $('list'); list.replaceChildren();
    $('empty').hidden = data.reviews.length > 0;
    for (const r of data.reviews) list.append(item(r));
  }

  function item(r) {
    const tags = [];
    if (r.status === 'hidden') tags.push(el('span', { className: 'tag', textContent: 'hidden' }));
    if (r.reports && !r.kept) tags.push(el('span', { className: 'tag', textContent: `${r.reports} report${r.reports > 1 ? 's' : ''}` }));
    if (r.kept) tags.push(el('span', { className: 'tag ok', textContent: 'kept' }));
    const del = el('button', { type: 'button', textContent: 'Delete' });
    del.addEventListener('click', async () => {
      if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Really delete?'; setTimeout(() => { del.dataset.sure = ''; del.textContent = 'Delete'; }, 4000); return; }
      await act(r.id, 'delete');
    });
    const keep = el('button', { type: 'button', className: 'quiet', textContent: 'Keep' }); keep.addEventListener('click', () => act(r.id, 'keep'));
    const hide = el('button', { type: 'button', className: 'quiet', textContent: 'Hide' }); hide.addEventListener('click', () => act(r.id, 'hide'));
    const actions = el('div', { className: 'line' }, del, keep);
    if (r.status !== 'hidden') actions.append(hide);
    return el('li', { className: 'item' },
      el('div', { className: 'meta' }, el('b', { textContent: r.loco }), el('span', { textContent: r.name || 'Anonymous' }), el('span', { textContent: '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating) }), el('span', { textContent: r.date + ' · #' + r.id }), ...tags),
      el('p', { className: 'body', textContent: r.body }), actions);
  }
  async function act(id, what) { try { await api(`/reviews/${id}/${what}`, {}); await load(); } catch (e) { showError(e); } }

  const NAMES = { home: 'Home', depot: 'Depot', contact: 'Contact & Legal' };
  async function loadVisits() {
    const { pages, days } = await api('/views');
    const row = (...cells) => el('tr', {}, ...cells.map((c, i) => el(i ? 'td' : 'th', { textContent: String(c), scope: i ? undefined : 'row' })));
    const sum = k => pages.reduce((a, p) => a + (p[k] || 0), 0);
    $('visit-pages').replaceChildren(...pages.map(p => row(NAMES[p.page] || p.page.replace(/^loco-/, 'Locomotive: '), p.today, p.week, p.total)),
      row('All pages', sum('today'), sum('week'), sum('total')));
    $('visit-days').replaceChildren(...(days.length ? days.map(d => row(d.day, d.n)) : [row('No visits yet', '')]));
  }

  async function loadWords() {
    const { words } = await api('/words');
    const ul = $('words'); ul.replaceChildren();
    if (!words.length) ul.append(el('li', { className: 'note', textContent: 'No custom words yet. The built-in lists still apply.' }));
    for (const w of words) {
      const rm = el('button', { type: 'button', className: 'quiet', textContent: 'Remove' });
      rm.addEventListener('click', async () => { try { await api('/words', { word: w.word, remove: true }); loadWords(); } catch (e) { showError(e); } });
      ul.append(el('li', { className: 'word' }, el('span', {}, el('b', { textContent: w.kind === 'block' ? 'Blocked: ' : 'Allowed: ' }), w.word), rm));
    }
  }
  $('word-form').addEventListener('submit', async e => {
    e.preventDefault();
    try { await api('/words', { word: $('word').value, kind: $('kind').value }); $('word').value = ''; loadWords(); } catch (err) { showError(err); }
  });

  $('test-btn').addEventListener('click', async () => {
    try {
      const { result } = await api('/test', { text: $('test-text').value });
      const say = { ok: '✓ Accepted', word: '✕ Refused: forbidden word', link: '✕ Refused: link', contact: '✕ Refused: e-mail or phone number' };
      $('test-out').textContent = say[result] || result;
    } catch (e) { showError(e); }
  });
})();
