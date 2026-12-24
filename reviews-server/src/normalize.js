// Text normalisation shared by the list builder, the Worker and the tests.
// The same folding is applied to the word lists and to every review, so
// "Ç0NNNNÄRD", "c.o.n.n.a.r.d", "с0nnаrd" (Cyrillic letters) and "connard" all meet.

const LIGATURES = { 'ß': 'ss', 'æ': 'ae', 'œ': 'oe', 'ø': 'o', 'đ': 'd', 'ð': 'd', 'ł': 'l', 'þ': 'th', 'ı': 'i', 'ſ': 's' };

// Look-alike letters from other scripts, mapped to Latin (for Latin words)…
const TO_LATIN = {
  'а': 'a', 'в': 'b', 'е': 'e', 'ё': 'e', 'к': 'k', 'м': 'm', 'н': 'h', 'о': 'o', 'р': 'p', 'с': 'c', 'т': 't', 'у': 'y', 'х': 'x',
  'і': 'i', 'ј': 'j', 'ѕ': 's', 'ԁ': 'd', 'ɡ': 'g', 'ո': 'n', 'ս': 'u', 'ν': 'v', 'α': 'a', 'ο': 'o', 'ρ': 'p', 'τ': 't', 'κ': 'k',
  'ι': 'i', 'ε': 'e', 'υ': 'u', 'χ': 'x', 'η': 'n', 'μ': 'u', 'β': 'b', 'ϲ': 'c', 'ѵ': 'v', 'ԝ': 'w', 'һ': 'h', 'ӏ': 'l', 'ɑ': 'a'
};
// …and Latin look-alikes mapped to Cyrillic (for Russian words typed with Latin letters).
const TO_CYRILLIC = { a: 'а', b: 'в', c: 'с', e: 'е', h: 'н', k: 'к', m: 'м', o: 'о', p: 'р', t: 'т', x: 'х', y: 'у', u: 'и', '3': 'з', '6': 'б', '0': 'о' };

// Digits and symbols used as letters ("leetspeak").
const LEET = { '0': 'o', '1': 'i', '2': 'z', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '8': 'b', '9': 'g', '@': 'a', '$': 's', '€': 'e', '£': 'l', '!': 'i', '|': 'i', '+': 't', '¡': 'i', '¢': 'c', '¥': 'y', '§': 's' };

const INVISIBLE = /[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0]/g;
const CYR = /[\u0400-\u04FF]/;
const LAT = /[a-z]/;

/** Lower case, compatibility forms (fullwidth, 𝓯𝓪𝓷𝓬𝔂 letters…), no accents, no invisible characters. */
function fold(s) {
  s = String(s).normalize('NFKC').toLowerCase().replace(INVISIBLE, '');
  s = s.replace(/[ßæœøđðłþıſ]/g, c => LIGATURES[c]);
  // Strip accents but keep the Cyrillic "й" (а base letter in Russian words).
  return s.replace(/й/g, '\u0001').normalize('NFKD').replace(/\p{M}/gu, '').replace(/\u0001/g, 'й').normalize('NFC');
}

/** Same word with Latin/Cyrillic look-alikes unified both ways. */
function scriptVariants(tok) {
  const out = new Set([tok]);
  if (CYR.test(tok)) out.add([...tok].map(c => TO_LATIN[c] || c).join(''));
  if (CYR.test(tok) && LAT.test(tok)) out.add([...tok].map(c => TO_CYRILLIC[c] || c).join(''));
  if (/[\u0370-\u03FF\u0500-\u052F\u0250-\u02AF]/.test(tok)) out.add([...tok].map(c => TO_LATIN[c] || c).join(''));
  return [...out];
}

/** Collapse any letter repeated 3+ times to 2 ("fuuuuck" → "fuuck"). */
const squeeze = s => s.replace(/(.)\1{2,}/gu, '$1$1');
/** Collapse every repeat to one letter ("connnnard" → "conard"). */
const dedup = s => s.replace(/(.)\1+/gu, '$1');

/**
 * Turns a text into the list of word tokens the filter checks, in two versions:
 * leet "1" read as "i" and as "l".
 */
function tokenize(text) {
  let s = fold(text);
  // Symbols used as letters only count when they touch a letter ("s@lope", "$alope", "c0n", "f!ck").
  s = s.replace(/[@$€£!|+¡¢¥§0-9]+/g, (m, i, all) => {
    const before = all[i - 1] || '', after = all[i + m.length] || '';
    return /\p{L}/u.test(before) || /\p{L}/u.test(after) ? m : ' '.repeat(m.length);
  });
  // Apostrophes split words (French "l'…"); other separators glued between letters are dropped ("c.o.n", "c-o-n", "c_o_n", "c*n").
  s = s.replace(/['’‘`´]/g, ' ');
  // "*" inside a word usually hides a letter ("f*ck"): kept as a wildcard, tried as each vowel later.
  s = s.replace(/(?<=[\p{L}\p{N}@$€£!|+¡¢¥§])\*(?=[\p{L}\p{N}@$€£!|+¡¢¥§])/gu, '\u0002');
  s = s.replace(/(?<=[\p{L}\p{N}@$€£!|+¡¢¥§\u0002])[.\-_*~^,:;·•°"«»()\[\]{}<>\/\\=#%&?]+(?=[\p{L}\p{N}@$€£!|+¡¢¥§\u0002])/gu, '');
  const variants = [s.replace(/1/g, 'i'), s.replace(/1/g, 'l')];
  return variants.map(v => {
    const raw = v.split(/[^\p{L}\p{N}@$€£!|+¡¢¥§\u0002]+/u).filter(Boolean)
      .map(t => [...t].map(c => LEET[c] || c).join(''));
    // Spaced-out letters: "c o n n a r d" → "connard" (runs of 3+ single characters).
    const toks = [];
    for (let i = 0; i < raw.length;) {
      if ([...raw[i]].length === 1) {
        let j = i; while (j < raw.length && [...raw[j]].length === 1) j++;
        if (j - i >= 3) { toks.push(raw.slice(i, j).join('')); }
        else toks.push(...raw.slice(i, j));
        i = j;
      } else toks.push(raw[i++]);
    }
    // Wildcards: "f\u0002ck" → fack, feck, fick, fock, fuck, and "fck" (star used as a separator).
    return toks.flatMap(t => {
      if (!t.includes('\u0002')) return [t];
      const n = (t.match(/\u0002/g) || []).length;
      if (n > 2) return [t.replace(/\u0002/g, '')];
      let out = [''];
      for (const c of t) out = c === '\u0002' ? out.flatMap(p => ['a', 'e', 'i', 'o', 'u', ''].map(v => p + v)) : out.map(p => p + c);
      return out;
    });
  });
}

/** Folds a list entry the same way as a review (used to build the lists). */
function foldEntry(w) {
  return fold(w).replace(/['’‘`´\-]/g, ' ').replace(/\s+/g, ' ').trim();
}

module.exports = { fold, foldEntry, tokenize, scriptVariants, squeeze, dedup };
