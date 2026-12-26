// Joins src/ into worker.js, the single file to paste into Cloudflare: node counter-server/build.mjs
import fs from 'node:fs';
const dir = new URL('.', import.meta.url), read = f => fs.readFileSync(new URL('src/' + f, dir), 'utf8');
const strip = s => s.replace(/^const \{[^}]+\} = require\([^)]+\);\s*$/gm, '').replace(/^module\.exports = [^;]+;\s*$/gm, '');
fs.writeFileSync(new URL('worker.js', dir), [
  '// Made by build.mjs from src/. Word lists: LDNOOBW "naughty-words" (CC BY 4.0, github.com/LDNOOBW) with additions.',
  `const LISTS = ${JSON.stringify(JSON.parse(read('lists.json')))};`, strip(read('normalize.js')), strip(read('filter.js')), read('worker.js')].join('\n\n'));
