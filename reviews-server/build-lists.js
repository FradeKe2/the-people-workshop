// Builds src/lists.json from the public multilingual list + extra-words.js,
// dropping entries that are ordinary words in another language
// (e.g. French "bite" = English "bite", Turkish "got" = English "got").
const fs = require('fs');
const naughty = require('naughty-words');
const { foldEntry, dedup } = require('./src/normalize');
const extra = require('./src/extra-words');

const DICT_LANGS = { en: 'english', fr: 'french', es: 'spanish', it: 'italian', de: 'german' };
const dicts = {};
for (const [code, name] of Object.entries(DICT_LANGS)) dicts[code] = new Set(require(`an-array-of-${name}-words`).map(foldEntry));

const NO_SPACES = new Set(['zh', 'ja', 'th']); // scripts written without spaces: matched inside the text
const allow = new Set(extra.ALLOW.map(foldEntry));
const badByLang = {};
for (const [lang, words] of Object.entries(naughty)) badByLang[lang] = new Set(words.map(foldEntry));
const allBad = new Set(Object.values(badByLang).flatMap(s => [...s]));

const tokens = new Set(), phrases = new Set(), inside = new Set(), dropped = [];
// Lists of the big languages are trusted as they are (their cross-language clashes are handled by hand in ALLOW);
// words from the other lists are dropped when they are ordinary English/French/Spanish/Italian/German words.
const MAJOR = new Set(['en', 'fr', 'es', 'it', 'de', 'pt']);
const majorBad = new Set([...MAJOR].flatMap(l => [...(badByLang[l] || [])]));
const isOrdinaryElsewhere = (w, lang) => !MAJOR.has(lang) && !majorBad.has(w) && Object.values(dicts).some(d => d.has(w));
const clashes = [];
for (const lang of MAJOR) for (const w of badByLang[lang] || []) {
  if (w.includes(' ') || allow.has(w) || [...w].length <= 3) continue;
  const hits = Object.entries(dicts).filter(([c, d]) => c !== lang && d.has(w) && !(badByLang[c] || new Set()).has(w)).map(([c]) => c);
  if (hits.length) clashes.push(`${w} [${lang}] ordinary in ${hits.join(',')}`);
}
fs.writeFileSync('clashes.txt', clashes.join('\n'));

for (const [lang, set] of Object.entries(badByLang)) {
  for (const w of set) {
    if (!w || allow.has(w)) continue;
    if (NO_SPACES.has(lang)) { if ([...w].length >= 2) inside.add(w); continue; }
    if (w.includes(' ')) { phrases.add(w); tokens.add(w.replace(/ /g, '')); continue; }
    if ([...w].length <= 3) { dropped.push(`${w} (${lang}, too short)`); continue; }
    if (isOrdinaryElsewhere(w, lang)) { dropped.push(`${w} (${lang}, ordinary word elsewhere)`); continue; }
    tokens.add(w);
  }
}
for (const raw of extra.BLOCK) {
  const w = foldEntry(raw);
  if (w.includes(' ')) { phrases.add(w); tokens.add(w.replace(/ /g, '')); } else tokens.add(w);
}
// Plurals / feminine forms of single words, unless that form is an ordinary word.
for (const w of [...tokens]) {
  if ([...w].length < 4 || /\s/.test(w)) continue;
  for (const f of [w + 's', w + 'es', w + 'e', w + 'z']) {
    if (tokens.has(f) || allow.has(f) || allBad.has(f)) continue;
    if (Object.values(dicts).some(d => d.has(f))) continue;
    tokens.add(f);
  }
}
// Repeated-letter forms ("connnnard" → "conard"), unless the squeezed form is an ordinary word.
const dedupSet = new Set();
for (const w of tokens) {
  const d = dedup(w);
  if ([...d].length < 4 || d === w || allow.has(d)) continue;
  if (Object.values(dicts).some(x => x.has(d)) && !allBad.has(d)) { dropped.push(`${d} (repeat-squeezed form of ${w} is an ordinary word)`); continue; }
  dedupSet.add(d);
}
const strong = extra.STRONG.map(foldEntry);

const out = { tokens: [...tokens].sort(), dedup: [...dedupSet].sort(), phrases: [...phrases].sort(), inside: [...inside].sort(), strong, allow: [...allow].sort() };
fs.writeFileSync('src/lists.json', JSON.stringify(out));
fs.writeFileSync('dropped.txt', dropped.join('\n'));
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])), 'dropped', dropped.length, 'bytes', JSON.stringify(out).length);
