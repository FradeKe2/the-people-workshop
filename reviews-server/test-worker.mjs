import { Miniflare } from 'miniflare';
import assert from 'node:assert/strict';

const TOKEN = 'test-admin-token-0123456789abcdef';
const mf = new Miniflare({
  modules: true, scriptPath: 'dist/worker.js', compatibilityDate: '2025-09-01',
  d1Databases: ['DB'], bindings: { ADMIN_TOKEN: TOKEN, ALLOWED_ORIGINS: 'https://fradeke2.github.io,http://localhost:8765' },
});
const O = { Origin: 'https://fradeke2.github.io' };
const post = (path, body, headers = O) => mf.dispatchFetch('https://w.test' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const get = (path, headers = O) => mf.dispatchFetch('https://w.test' + path, { headers });
const review = (extra = {}) => ({ loco: 'np-z-8', rating: 5, name: 'Railfan', text: 'Superb model, the cylinder cocks look great!', elapsed: 9000, ...extra });
let r, j;

r = await get('/api/reviews?loco=np-z-8'); j = await r.json();
assert.equal(r.status, 200); assert.equal(j.count, 0);
assert.equal(r.headers.get('access-control-allow-origin'), 'https://fradeke2.github.io');
assert.equal(r.headers.get('set-cookie'), null);

r = await get('/api/reviews?loco=np-z-8', { Origin: 'https://evil.example' });
assert.equal(r.headers.get('access-control-allow-origin'), null, 'no CORS for other sites');

r = await post('/api/reviews', review()); j = await r.json();
assert.equal(r.status, 201, JSON.stringify(j)); const firstId = j.review.id;
r = await post('/api/reviews', review()); assert.equal(r.status, 409, 'duplicate refused');
r = await post('/api/reviews', review({ text: 'T\'es un c0nn4rd, nul ce modèle' })); j = await r.json(); assert.equal(r.status, 422); assert.equal(j.error, 'words');
r = await post('/api/reviews', review({ name: 'f.u.c.k', text: 'Fine model overall, thanks a lot.' })); assert.equal(r.status, 422, 'name filtered');
r = await post('/api/reviews', review({ text: 'Get mods at cheap-mods.ru today!!' })); j = await r.json(); assert.equal(j.error, 'link');
r = await post('/api/reviews', review({ text: 'short' })); assert.equal(r.status, 400);
r = await post('/api/reviews', review({ rating: 7, text: 'Rating out of range test text' })); assert.equal(r.status, 400);
r = await post('/api/reviews', review({ loco: 'up-9000', text: 'Unknown loco should be refused' })); assert.equal(r.status, 404);
r = await post('/api/reviews', review({ website: 'http://bot', text: 'Bot text that fills honeypot' })); j = await r.json(); assert.equal(j.pending, true);
r = await post('/api/reviews', review({ elapsed: 500, text: 'Too fast to be a human here' })); j = await r.json(); assert.equal(j.pending, true);
r = await post('/api/reviews', review({ text: 'From another site entirely ok' }), { Origin: 'https://evil.example' }); assert.equal(r.status, 403);
r = await mf.dispatchFetch('https://w.test/api/reviews', { method: 'POST', headers: { ...O, 'Content-Type': 'text/plain' }, body: JSON.stringify(review({ text: 'plain text form post attempt' })) }); assert.equal(r.status, 400);
r = await post('/api/reviews', review({ text: 'x'.repeat(5000) })); assert.equal(r.status, 400, 'oversized body');
r = await post('/api/reviews', review({ text: '<script>alert(1)</script> nice loco though', rating: 3 })); assert.equal(r.status, 201, 'html is stored as text and escaped by the site');

r = await get('/api/reviews?loco=np-z-8'); j = await r.json();
assert.equal(j.count, 2); assert.equal(j.average, 4); assert.match(j.reviews[0].date, /^\d{4}-\d\d-\d\d$/);
assert.deepEqual(Object.keys(j.reviews[0]).sort(), ['date', 'id', 'name', 'rating', 'text']);

for (let i = 0; i < 3; i++) await post(`/api/reviews/${firstId}/report`, {});
r = await get('/api/reviews?loco=np-z-8'); j = await r.json(); assert.equal(j.count, 1, 'hidden after 3 reports');

// Admin
r = await get('/api/admin/reviews?view=flagged', {}); assert.equal(r.status, 401);
r = await get('/api/admin/reviews?view=flagged', { Authorization: 'Bearer wrong-token-wrong-token-wrong' }); assert.equal(r.status, 401);
const A = { Authorization: 'Bearer ' + TOKEN };
r = await get('/api/admin/reviews?view=flagged', A); j = await r.json(); assert.equal(j.reviews.length, 1); assert.equal(j.reviews[0].status, 'hidden');
r = await post(`/api/admin/reviews/${firstId}/keep`, {}, A); assert.equal(r.status, 200);
for (let i = 0; i < 5; i++) await post(`/api/reviews/${firstId}/report`, {});
r = await get('/api/reviews?loco=np-z-8'); j = await r.json(); assert.equal(j.count, 2, 'kept review stays visible');
r = await post('/api/admin/words', { word: 'Choo-Choo', kind: 'block' }, A); j = await r.json(); assert.equal(j.word, 'choo choo');
r = await post('/api/reviews', review({ text: 'What a choo choo machine, love it' })); assert.equal(r.status, 422, 'custom phrase blocked');
r = await post('/api/admin/words', { word: 'Bamboula', kind: 'allow' }, A);
r = await post('/api/admin/test', { text: 'bamboula is a dance' }, A); j = await r.json(); assert.equal(j.result, 'ok', 'custom allow');
r = await post(`/api/admin/reviews/${firstId}/delete`, {}, A);
r = await get('/api/admin/reviews?view=all', A); j = await r.json(); assert.equal(j.reviews.length, 1);
r = await post('/api/admin/test', { text: 'test' }, { ...A, Origin: 'https://evil.example' }); assert.equal(r.status, 403, 'admin API refuses other origins');

r = await get('/admin'); const html = await r.text();
assert.match(r.headers.get('content-security-policy'), /script-src 'self'/); assert.match(html, /Reviews admin/);
r = await get('/admin.js'); assert.equal(r.status, 200);

// Visits
r = await post('/api/views', { page: 'home' }); j = await r.json(); assert.equal(j.views, 1);
r = await post('/api/views', { page: 'home' }); j = await r.json(); assert.equal(j.views, 2);
r = await post('/api/views', { page: 'loco-np-z-8' }); j = await r.json(); assert.equal(j.views, 1);
r = await post('/api/views', { page: 'loco-up-9000' }); assert.equal(r.status, 404);
r = await post('/api/views', { page: '<script>' }); assert.equal(r.status, 404);
r = await post('/api/views', { page: 'home' }, { Origin: 'https://evil.example' }); assert.equal(r.status, 403);
r = await get('/api/admin/views', A); j = await r.json();
assert.equal(j.pages.find(p => p.page === 'home').total, 2); assert.equal(j.days[0].n, 3);
r = await get('/api/admin/views', {}); assert.equal(r.status, 401);

// Busy limit: 30 reviews per 10 minutes on the whole site
let last;
for (let i = 0; i < 31; i++) last = await post('/api/reviews', review({ loco: ['p38-0001', 'np-z-6', 'prr-q1'][i % 3], text: `Load test review number ${i} for the site` }));
assert.equal(last.status, 429);

await mf.dispose();
console.log('worker tests OK');
