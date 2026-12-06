/* Kapas synthesis worker: snt_* WASM stays off the main thread. */
'use strict';

let G2P = null;
let VOICE = null;
let META = null;
let FRONT = null;
let DEC = null;
let FRONT_PTR = 0;
let DEC_PTR = 0;
let sampleRate = 22050;

function halfToFloat(h) {
  const s = (h & 0x8000) ? -1 : 1;
  const e = (h >> 10) & 0x1f;
  const f = h & 0x3ff;
  if (e === 0) return s * Math.pow(2, -14) * (f / 1024);
  if (e === 31) return f ? NaN : s * Infinity;
  return s * Math.pow(2, e - 15) * (1 + f / 1024);
}

function decodeTensor(blob, t) {
  const dv = new DataView(blob);
  const off = t.offset_bytes;
  const n = t.nbytes;
  const out = new Float32Array(t.dtype === 'float16' ? n / 2 : n);
  if (t.dtype === 'float16') {
    for (let i = 0; i < out.length; i++) out[i] = halfToFloat(dv.getUint16(off + i * 2, true));
  } else if (t.dtype === 'int8') {
    const q = new Int8Array(blob, off, n);
    const s = t.scale || 1;
    for (let j = 0; j < out.length; j++) out[j] = q[j] * s;
  } else if (t.dtype === 'float32') {
    for (let k = 0; k < n / 4; k++) out[k] = dv.getFloat32(off + k * 4, true);
  } else if (t.dtype === 'int32') {
    for (let m = 0; m < n / 4; m++) out[m] = dv.getInt32(off + m * 4, true);
  } else {
    throw new Error('unsupported tensor dtype ' + t.dtype);
  }
  return out;
}

function concatF32(parts) {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Float32Array(total);
  let pos = 0;
  for (const p of parts) { out.set(p, pos); pos += p.length; }
  return out;
}

function buildVoiceBlob(weights, manifest, golden, comps, metaBytes) {
  const queues = {};
  for (const c of comps) {
    for (const t of (manifest.components[c].tensors || [])) {
      if (!queues[t.name]) queues[t.name] = [];
      queues[t.name].push(decodeTensor(weights, t));
    }
  }
  const parts = golden.tensors.map((t) => {
    const q = queues[t.name];
    if (!q || !q.length) throw new Error('missing tensor ' + t.name);
    return q.shift();
  });
  const body = concatF32(parts);
  const out = new Uint8Array(metaBytes.byteLength + body.length * 4);
  out.set(new Uint8Array(metaBytes), 0);
  new Float32Array(out.buffer, metaBytes.byteLength, body.length).set(body);
  return out.buffer;
}

async function init() {
  importScripts('voice/snt_g2p.js', 'voice/snt_voice.js');

  const KapasG2P = self.KapasG2P;
  const KapasVoice = self.KapasVoice;
  if (!KapasG2P || !KapasVoice) throw new Error('runtime scripts not loaded in worker');

  const [g2p, voice, meta, manifest, frontGolden, decGolden, frontMeta, decMeta, weights] = await Promise.all([
    KapasG2P({ locateFile: (x) => 'voice/' + x }),
    KapasVoice({ locateFile: (x) => 'voice/' + x }),
    fetch('voice/meta.json').then((r) => r.json()),
    fetch('voice/manifest.q8h.json').then((r) => r.json()),
    fetch('voice/front_golden.json').then((r) => r.json()),
    fetch('voice/dec_golden.json').then((r) => r.json()),
    fetch('voice/front_meta.bin').then((r) => r.arrayBuffer()),
    fetch('voice/dec_meta.bin').then((r) => r.arrayBuffer()),
    fetch('voice/weights.q8h.bin').then((r) => r.arrayBuffer()),
  ]);

  G2P = g2p;
  VOICE = voice;
  META = meta;
  sampleRate = META.sample_rate || 22050;

  FRONT = buildVoiceBlob(weights, manifest, frontGolden, ['duration', 'acoustic'], frontMeta);
  DEC = buildVoiceBlob(weights, manifest, decGolden, ['decoder'], decMeta);

  // Allocate/copy model blobs once, not per text chunk.
  FRONT_PTR = VOICE._malloc(FRONT.byteLength);
  VOICE.HEAPU8.set(new Uint8Array(FRONT), FRONT_PTR);
  DEC_PTR = VOICE._malloc(DEC.byteLength);
  VOICE.HEAPU8.set(new Uint8Array(DEC), DEC_PTR);

  const ir = G2P._snt_g2p_init();
  const setVoice = G2P.cwrap('snt_g2p_set_voice', 'number', ['string', 'number']);
  const vr = setVoice('id', 4);
  if (ir < 0 || vr < 0) throw new Error('Kapas init failed g2p=' + ir + ' voice=' + vr);

  self.postMessage({ type: 'ready', sr: sampleRate });
}

function synthesize(text, style, lengthScale) {
  if (!G2P || !VOICE || !FRONT || !DEC) throw new Error('Kapas worker not ready');

  const safeText = String(text || '').trim();
  const tp = G2P._malloc(G2P.lengthBytesUTF8(safeText) + 1);
  G2P.stringToUTF8(safeText, tp, G2P.lengthBytesUTF8(safeText) + 1);

  const opCap = Math.max(1024, safeText.length * 4 + 32);
  const op = G2P._malloc(opCap * 4);
  const n = G2P._snt_g2p_text_to_ids(tp, op, opCap);
  const ids = n > 0 ? new Int32Array(G2P.HEAP32.buffer, op, n).slice() : new Int32Array(0);
  G2P._free(tp);
  G2P._free(op);
  if (n <= 0) throw new Error('phonemizer returned ' + n);

  const ip = VOICE._malloc(ids.length * 4);
  VOICE.HEAP32.set(ids, ip >> 2);

  const sr = sampleRate;
  const cap = 20 * sr;
  const outp = VOICE._malloc(cap * 4);
  const rc = VOICE._snt_voice_synthesize(FRONT_PTR, DEC_PTR, ip, ids.length, lengthScale || 1.0, outp, cap);

  VOICE._free(ip);
  if (rc <= 0) { VOICE._free(outp); throw new Error('synthesize returned ' + rc); }

  const pcm = new Float32Array(rc);
  pcm.set(VOICE.HEAPF32.subarray(outp >> 2, (outp >> 2) + rc));
  VOICE._free(outp);
  return { pcm, sr, ids: n };
}

self.onmessage = async (e) => {
  const data = e.data || {};
  try {
    if (data.type === 'init') {
      await init();
      return;
    }
    if (data.type === 'synthesize') {
      const style = data.style || {};
      const res = synthesize(data.text, style, (style && style.lengthScale) || 1.0);
      self.postMessage(
        { type: 'pcm', id: data.id, token: data.token, pcm: res.pcm, sr: res.sr, ids: res.ids, samples: res.pcm.length },
        [res.pcm.buffer]
      );
      return;
    }
  } catch (err) {
    self.postMessage({ type: 'error', id: data.id, token: data.token, message: err && err.message ? err.message : String(err) });
  }
};
