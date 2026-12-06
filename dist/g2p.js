// Clean-room Malay grapheme-to-phoneme for Kapas TTS.
// MIT. Uses only the MIT Piper phoneme-id map; no espeak-ng or G2P WASM.

const TOKEN_RE = /[A-Za-zé]+|[.,!?;:'’\-]|\s+/g;

const DIGRAPHS = {
  ng: 'ŋ', ny: 'ɲ', sy: 'ʃ', sh: 'ʃ', kh: 'x', gh: 'ɣ', ch: 'c',
};

const SINGLE = {
  a: 'a', b: 'b', c: 'c', d: 'd', e: 'e', f: 'f', g: 'ɡ', h: 'h', i: 'i',
  j: 'j', k: 'k', l: 'l', m: 'm', n: 'n', o: 'o', p: 'p', q: 'k', r: 'r',
  s: 's', t: 't', u: 'u', v: 'v', w: 'w', x: 'x', y: 'j', z: 'z', é: 'e',
};

function stripAccents(text) {
  return text.normalize('NFD').replace(/\p{Mn}/gu, '');
}

export function createG2P(phonemeIdMap) {
  const idMap = new Map();
  for (const [key, ids] of Object.entries(phonemeIdMap || {})) {
    if (Array.isArray(ids) && ids.length) idMap.set(key, ids[0]);
  }

  function graphemes(word) {
    const w = stripAccents(word).toLowerCase().replace(/’/g, "'");
    let out = '';
    for (let i = 0; i < w.length;) {
      const two = w.slice(i, i + 2);
      if (Object.prototype.hasOwnProperty.call(DIGRAPHS, two)) {
        out += DIGRAPHS[two];
        i += 2;
        continue;
      }
      const ch = w[i];
      let ph = SINGLE[ch];
      if (ph) {
        if (ch === 'e' && i === w.length - 1) ph = 'ə';
        out += ph;
      }
      i += 1;
    }
    return out;
  }

  function phonemize(text) {
    let out = '';
    for (const tok of String(text).match(TOKEN_RE) || []) {
      if (/^\s+$/.test(tok)) out += ' ';
      else if (/^[.,!?;:'-]$/.test(tok)) out += tok;
      else {
        const ph = graphemes(tok);
        if (ph) out += ph;
      }
    }
    return out.trim();
  }

  function textToIds(text) {
    const ph = phonemize(text);
    const ids = [];
    if (idMap.has('^')) ids.push(idMap.get('^'));
    for (const ch of ph) if (idMap.has(ch)) ids.push(idMap.get(ch));
    if (idMap.has('$')) ids.push(idMap.get('$'));
    return Int32Array.from(ids);
  }

  return { phonemize, textToIds };
}
