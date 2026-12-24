// The review filter. Returns null when the text is fine, or a short reason code.
const { fold, tokenize, scriptVariants, squeeze, dedup } = require('./normalize');

function makeFilter(lists) {
  const tokens = new Set(lists.tokens), dedupSet = new Set(lists.dedup), allow = new Set(lists.allow);
  const phrases = lists.phrases, inside = lists.inside, strong = lists.strong;

  return function check(text, custom = { block: [], allow: [] }) {
    const extraBlock = new Set(custom.block), extraAllow = new Set(custom.allow);
    const raw = String(text);
    const folded = fold(raw);

    // 1. Links, e-mail addresses and phone numbers: spam and personal data.
    const TLD = '(com|net|org|info|biz|io|co|me|ly|gg|tk|ru|cn|xyz|top|site|online|app|dev|link|shop|club|fr|de|uk|us|eu|be|ch|ca|es|it|nl|pl|br|in|tv|cc|to|su|ai)';
    if (/(https?|ftp):|www\s*\./u.test(folded)) return 'link';
    if (new RegExp(`[\\p{L}\\p{N}-]{2,}(\\.|\\s*[\\(\\[]\\s*(dot|point)\\s*[\\)\\]]\\s*)${TLD}(?![\\p{L}\\p{N}])`, 'u').test(folded)) return 'link';
    if (/[\p{L}\p{N}._%+-]+\s*(@|\(at\)|\[at\])\s*[\p{L}\p{N}-]+\s*\.\s*\p{L}{2,}/u.test(folded)) return 'contact';
    if ((folded.match(/\d/g) || []).length >= 9 && /(\+?\d[\s.\-()]*){9,}/.test(folded)) return 'contact';
    if (/discord\s*(gg|\.gg|server)|t\s*\.\s*me\//.test(folded)) return 'link';

    // 2. Words, in each spelling variant.
    const variants = tokenize(raw);
    for (const toks of variants) {
      for (const t0 of toks) {
        for (const t of scriptVariants(t0)) {
          if (allow.has(t) || extraAllow.has(t)) continue;
          if (tokens.has(t) || extraBlock.has(t)) return 'word';
          const sq = squeeze(t);
          if (sq !== t && !allow.has(sq) && !extraAllow.has(sq) && (tokens.has(sq) || extraBlock.has(sq))) return 'word';
          const dd = dedup(t);
          // A letter repeated 3+ times is deliberate ("fuuuuck", "connnnard"): compare without repeats.
          if (dd !== t && /(.)\1{2,}/u.test(t) && !allow.has(dd) && !extraAllow.has(dd) && [...dd].length >= 4) {
            if (dedupSet.has(dd) || tokens.has(dd) || extraBlock.has(dd)) return 'word';
          }
        }
      }
      // 3. Phrases ("fils de pute"), on the token sequence.
      const line = ' ' + toks.map(t => scriptVariants(t).pop()).join(' ') + ' ';
      const line2 = ' ' + toks.join(' ') + ' ';
      for (const p of phrases) if (line.includes(' ' + p + ' ') || line2.includes(' ' + p + ' ')) return 'word';
      for (const p of extraBlock) if (p.includes(' ') && (line.includes(' ' + p + ' ') || line2.includes(' ' + p + ' '))) return 'word';
      // 4. Strong words glued to anything ("xxniggerxx", "n_i_g_g_e_r" with odd separators).
      const compact = squeeze(toks.join(''));
      for (const w of strong) if (compact.includes(w)) {
        if ([...extraAllow].some(a => a.includes(w) && compact.includes(a.replace(/\s/g, '')))) continue;
        return 'word';
      }
    }
    // 5. Languages written without spaces (Chinese, Japanese, Thai): searched inside the text.
    const dense = folded.replace(/\s+/g, '');
    for (const w of inside) if (dense.includes(w)) return 'word';
    return null;
  };
}

module.exports = { makeFilter };
