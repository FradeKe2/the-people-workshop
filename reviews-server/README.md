# Reviews server

Anonymous reviews for The People Workshop: a Cloudflare Worker with a D1 database.

- Stored per review: locomotive, rating, optional name, text, date, number of reports. No IP, no cookie, no account.
- Filter (server side): case, accents, look-alike letters from other alphabets, leetspeak (`c0nn4rd`, `$alope`),
  stretched letters (`fuuuuck`), separators (`c.o.n`, `c o n`, `f*ck`), multilingual lists (LDNOOBW, CC BY 4.0)
  plus `src/extra-words.js`; links, e-mail addresses and phone numbers refused.
- Reports: a review reported 3 times is hidden until checked on `/admin`.
- Admin page: `https://<worker>/admin`, with the `ADMIN_TOKEN` secret. Words can be blocked or allowed there too.

## Change and rebuild

```
npm install
node build-lists.js   # word lists → src/lists.json
node test-filter.js   # filter tests
node build.js         # → dist/worker.js (paste this into the Cloudflare dashboard)
node test-worker.mjs  # full server test with a local database
```
