/* The People Workshop: anonymous reviews on each locomotive page.
   No cookies, no storage, no account: requests are sent without credentials or referrer.
   Everything shown comes from the reviews server and is written with textContent, never as HTML. */
(() => {
  'use strict';
  const API = (() => {
    try { const u = new URL((window.WORKSHOP_DATA || {}).reviewsApi || ''); return u.protocol === 'https:' || u.hostname === 'localhost' ? u.origin : ''; }
    catch { return ''; }
  })();

  const T = {
    title: 'Reviews', write: 'Write a Review', rating: 'Your rating', name: 'Name', optional: '(optional)', review: 'Your review',
    post: 'Post Review', sending: 'Sending…', none: 'No reviews yet. Be the first to share what you think.',
    count: n => n === 1 ? '1 review' : `${n} reviews`, outOf: r => `${r} out of 5`, anonymous: 'Anonymous',
    more: 'Show More Reviews', report: 'Report', reportSure: 'Report this review?', reported: 'Reported. Thanks.',
    note: 'No account, no cookies. Only your name (if you give one), your rating, your review and the date are published and kept. Insults, hateful words, links and contact details are refused automatically.',
    privacy: 'Privacy and rules', loadFail: "Reviews couldn't be loaded right now. Please try again later.",
    thanks: 'Thanks! Your review is online.',
    err: {
      words: "Your review contains words that aren't allowed here. Please rephrase it.",
      link: "Links aren't allowed in reviews.",
      contact: "Please don't post e-mail addresses or phone numbers.",
      duplicate: 'This review has already been posted.',
      busy: 'Lots of reviews right now. Please try again in a few minutes.',
      slow: 'Too many attempts. Please wait a minute.',
      length: 'Reviews must be between 10 and 1,000 characters.',
      rating: 'Please choose a rating from 1 to 5 stars.',
      name: 'The name can be 32 characters at most.',
      other: "Your review couldn't be sent. Please try again later.",
    },
  };
  const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); e.append(...kids); return e; };
  const stars = r => '★'.repeat(r) + '☆'.repeat(5 - r);
  const fmt = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''; };
  const call = (path, body) => fetch(API + path, {
    method: body ? 'POST' : 'GET', mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
    headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined,
  }).then(async res => ({ ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) }));

  function mount(root, loco, home = '') {
    const box = root.querySelector('[data-reviews]');
    if (!box || !API || !loco) return;
    const shownAt = performance.now();
    let items = [], showAll = false;

    const summary = el('p', { className: 'rv-summary' });
    const list = el('ul', { className: 'list rv-list' });
    const moreBtn = el('button', { type: 'button', className: 'btn plain rv-more', textContent: T.more, hidden: true });
    moreBtn.addEventListener('click', () => { showAll = true; draw(); });
    const status = el('p', { className: 'foot rv-load', role: 'status' });

    function draw() {
      list.replaceChildren();
      const visible = showAll ? items : items.slice(0, 5);
      for (const r of visible) list.append(item(r));
      moreBtn.hidden = showAll || items.length <= 5;
      list.hidden = !items.length;
    }
    function setSummary(count, average) {
      summary.replaceChildren();
      if (!count) { summary.append(el('span', { className: 'sub', textContent: T.none })); return; }
      summary.append(el('span', { className: 'rv-avg', textContent: average.toFixed(1) }),
        el('span', { className: 'rv-stars', textContent: stars(Math.round(average)), ariaLabel: T.outOf(average.toFixed(1)), role: 'img' }),
        el('span', { className: 'sub', textContent: T.count(count) }));
    }
    function item(r) {
      const report = el('button', { type: 'button', className: 'btn plain mini rv-report', textContent: T.report });
      let timer;
      report.addEventListener('click', async () => {
        if (report.dataset.step !== 'sure') { report.dataset.step = 'sure'; report.textContent = T.reportSure; clearTimeout(timer); timer = setTimeout(() => { report.dataset.step = ''; report.textContent = T.report; }, 4000); return; }
        clearTimeout(timer); report.disabled = true; report.textContent = T.reported;
        try { await call(`/api/reviews/${encodeURIComponent(r.id)}/report`, {}); } catch { /* nothing to do */ }
      });
      return el('li', { className: 'row rv-item' },
        el('div', { className: 'rv-head' },
          el('b', { className: 'rv-name', textContent: r.name || T.anonymous }),
          el('span', { className: 'rv-stars', textContent: stars(r.rating), ariaLabel: T.outOf(r.rating), role: 'img' }),
          el('span', { className: 'sub rv-date', textContent: fmt(r.date) })),
        el('p', { className: 'rv-text', textContent: r.text }), report);
    }

    /* Form */
    const msg = el('p', { className: 'rv-msg', role: 'status', ariaLive: 'polite' });
    const legend = el('legend', { className: 'rv-label', textContent: T.rating });
    const starSet = el('fieldset', { className: 'rv-rate' }, legend);
    const starRow = el('div', { className: 'rv-rate-row' });
    for (let i = 1; i <= 5; i++) {
      const id = `rv-${loco}-${i}`;
      const input = el('input', { type: 'radio', name: 'rating', value: String(i), id, className: 'rv-radio', required: i === 1 });
      const label = el('label', { htmlFor: id, className: 'rv-star', textContent: '★', title: T.outOf(i) });
      label.dataset.v = String(i);
      label.append(el('span', { className: 'vh', textContent: T.outOf(i) }));
      starRow.append(input, label);
    }
    starSet.append(starRow);
    const paint = n => starRow.querySelectorAll('.rv-star').forEach(l => l.classList.toggle('on', +l.dataset.v <= n));
    const chosen = () => +(starRow.querySelector('input:checked') || {}).value || 0;
    starRow.addEventListener('change', () => paint(chosen()));
    starRow.addEventListener('mouseover', e => { const l = e.target.closest('.rv-star'); if (l) paint(+l.dataset.v); });
    starRow.addEventListener('mouseleave', () => paint(chosen()));

    const nameIn = el('input', { type: 'text', maxLength: 32, autocomplete: 'off', spellcheck: false, id: `rv-name-${loco}` });
    const textIn = el('textarea', { maxLength: 1000, minLength: 10, required: true, rows: 4, id: `rv-text-${loco}` });
    const counter = el('span', { className: 'foot rv-count', textContent: '0 / 1000', ariaHidden: 'true' });
    textIn.addEventListener('input', () => { counter.textContent = `${textIn.value.length} / 1000`; });
    // Honeypot: invisible to people, filled in by bots.
    const trap = el('input', { type: 'text', name: 'website', tabIndex: -1, autocomplete: 'off' });
    const trapBox = el('div', { className: 'rv-trap' }, el('label', { textContent: 'Website' }, trap)); trapBox.setAttribute('aria-hidden', 'true');
    const send = el('button', { type: 'submit', className: 'btn prominent', textContent: T.post });
    const privacy = el('a', { href: home + '#reviews-privacy', textContent: T.privacy });

    const form = el('form', { className: 'rv-form', noValidate: true },
      el('h3', { className: 'rv-form-title', textContent: T.write }),
      starSet,
      el('label', { className: 'rv-label', htmlFor: nameIn.id }, T.name + ' ', el('span', { className: 'sub', textContent: T.optional })), nameIn,
      el('label', { className: 'rv-label', htmlFor: textIn.id, textContent: T.review }), textIn, counter, trapBox,
      el('p', { className: 'foot rv-note' }, T.note + ' ', privacy),
      el('div', { className: 'rv-send' }, send), msg);

    form.addEventListener('submit', async e => {
      e.preventDefault();
      msg.className = 'rv-msg';
      const rating = chosen(), text = textIn.value.trim();
      if (!rating) { msg.textContent = T.err.rating; msg.classList.add('bad'); return; }
      if (text.length < 10 || text.length > 1000) { msg.textContent = T.err.length; msg.classList.add('bad'); textIn.focus(); return; }
      send.disabled = true; send.textContent = T.sending; msg.textContent = '';
      try {
        const { ok, data } = await call('/api/reviews', { loco, rating, name: nameIn.value.trim(), text, website: trap.value, elapsed: Math.round(performance.now() - shownAt) });
        if (ok) {
          if (data.review) { items.unshift(data.review); total += 1; sum += data.review.rating; setSummary(total, sum / total); draw(); }
          form.reset(); paint(0); counter.textContent = '0 / 1000';
          msg.textContent = T.thanks; msg.classList.add('good');
        } else { msg.textContent = T.err[data.error] || T.err.other; msg.classList.add('bad'); }
      } catch { msg.textContent = T.err.other; msg.classList.add('bad'); }
      send.disabled = false; send.textContent = T.post;
    });

    box.replaceChildren(el('h2', { className: 'hdr', textContent: T.title }), summary, status, list, moreBtn, form);
    let total = 0, sum = 0;
    call('/api/reviews?loco=' + encodeURIComponent(loco)).then(({ ok, data }) => {
      if (!ok || !Array.isArray(data.reviews)) throw new Error();
      items = data.reviews; total = data.count || 0; sum = (data.average || 0) * total;
      setSummary(total, data.average || 0); draw();
    }).catch(() => { status.textContent = T.loadFail; list.hidden = true; });
  }

  window.WorkshopReviews = { mount, enabled: !!API };
})();
