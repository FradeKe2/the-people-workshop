/* The People Workshop: contact form. Messages go to the Workshop's own server, without cookies or referrer. */
{
  const form = document.getElementById('contact-form'), out = document.getElementById('form-status');
  let api = '';
  try { const u = new URL((window.WORKSHOP_DATA || {}).counterApi || ''); if (u.protocol === 'https:') api = u.origin; } catch { /* no server: the form says so */ }
  if (form && out) {
    const opened = performance.now(), send = form.querySelector('button[type=submit]'), F = form.elements;
    const ERR = {
      email: 'Please enter a valid email address, so I can reply', message: 'Your message must be between 10 and 4,000 characters', name: 'The name can be 80 characters at most',
      busy: 'Too many messages right now, please try again in 10 minutes', other: "Your message couldn't be sent, please try again later",
      silent: "The server didn't answer, so your message may or may not have arrived. You can press Send again: it won't arrive twice."
    };
    const say = (text, field) => {
      out.textContent = text; out.className = field === true ? 'form-status good' : 'form-status bad';
      [F.email, F.message, F.name].forEach(i => i.removeAttribute('aria-invalid'));
      if (field && field !== true) { field.setAttribute('aria-invalid', 'true'); field.focus(); }
    };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const text = F.message.value.trim();
      if (!F.email.value.trim() || !F.email.checkValidity()) return say(ERR.email, F.email);
      if (text.length < 10) return say(ERR.message, F.message);
      if (!api) return say(ERR.other);
      send.disabled = true; send.textContent = 'Sending…'; out.textContent = '';
      try {
        const r = await fetch(api + '/api/messages', {method: 'POST', mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: AbortSignal.timeout(20000), headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({topic: F.topic.value, name: F.name.value.trim(), email: F.email.value.trim(), message: text, website: F.website.value, elapsed: Math.round(performance.now() - opened)})});
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.ok) { form.reset(); say('Message sent, thank you', true); }
        else if (r.status >= 500) say(ERR.silent);
        else say(ERR[d.error] || ERR.other, F[d.error] instanceof HTMLElement ? F[d.error] : null);
      } catch { say(ERR.silent); }
      send.disabled = false; send.textContent = 'Send';
    });
  }
}
