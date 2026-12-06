// @suarify/kapas-tts — browser TTS for Bahasa Melayu.
// One trained 513k-param model + a palette of voice styles created at
// synthesis time (pitch, brightness, bass and bandwidth shaping).
//
// Runtime: clean-room JS G2P + bundled voice WASM.
// No espeak-ng G2P runtime is used. Voice weights are fetched lazily and cached.

const DEFAULT_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/suarify/kapas-tts-js@gh-pages/dist/';
const DEFAULT_VOICE_BASE = 'https://cdn.jsdelivr.net/gh/suarify/kapas-tts-js@gh-pages/voice/';
const CONFIG_FILE = 'piper-phoneme-config.json';
const VOICE_SCRIPT = 'snt_voice.js';
const VOICE_GLOBAL = 'KapasVoice'; // factory name inside the bundled UMD file
const MAX_PHONEME_IDS = 1024;
const DEFAULT_MAX_SECONDS = 20;
const SR = 22050;

import { createG2P } from './g2p.js';

const scriptLoadPromises = new Map();

function joinUrl(base, path) {
  return (base.endsWith('/') ? base : base + '/') + path;
}

function loadScript(url) {
  if (scriptLoadPromises.has(url)) return scriptLoadPromises.get(url);
  const p = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => resolve();
    s.onerror = () => { scriptLoadPromises.delete(url); reject(new Error('failed to load ' + url)); };
    document.head.appendChild(s);
  });
  scriptLoadPromises.set(url, p);
  return p;
}

function pcmToWav(pcm, sampleRate) {
  const b = new ArrayBuffer(44 + pcm.length * 2);
  const v = new DataView(b);
  const s = (o, x) => { for (let i = 0; i < x.length; i++) v.setUint8(o + i, x.charCodeAt(i)); };
  s(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); s(8, 'WAVE'); s(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  s(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) {
    const q = Math.max(-1, Math.min(1, pcm[i]));
    v.setInt16(44 + i * 2, q < 0 ? q * 0x8000 : q * 0x7fff, true);
  }
  return new Blob([b], { type: 'audio/wav' });
}

// --- Voice styling -------------------------------------------------------
// Pitch is changed by resampling the waveform. Timbre is changed by simple
// one-pole low/high filtering, which is enough to make one trained speaker
// read as a small palette of distinct characters. These are DSP variations,
// not separately trained speakers.
export const VOICE_PRESETS = {
  katijah: { label: 'Katijah', pitch: 0, brightness: 0, bass: 0, lowpassHz: 0, highpassHz: 0 },
  kamarul: { label: 'Kamarul', pitch: -4, brightness: -0.12, bass: 0.28, lowpassHz: 4200, highpassHz: 0 },
  aina:    { label: 'Aina',    pitch: 3, brightness: 0.28, bass: 0, lowpassHz: 0, highpassHz: 0 },
  hakim:   { label: 'Hakim',   pitch: -7, brightness: -0.2, bass: 0.35, lowpassHz: 3400, highpassHz: 0 },
  manja:   { label: 'Manja',   pitch: 7, brightness: 0.4, bass: 0, lowpassHz: 0, highpassHz: 0 },
  radio:   { label: 'Radio',   pitch: 0, brightness: 0, bass: 0, lowpassHz: 3200, highpassHz: 300 },
};

function lowpassFilter(input, sr, cutoffHz) {
  if (!cutoffHz || cutoffHz >= sr / 2) return input;
  const a = 1 - Math.exp((-2 * Math.PI * cutoffHz) / sr);
  const out = new Float32Array(input.length);
  let y = 0;
  for (let i = 0; i < input.length; i++) { y += a * (input[i] - y); out[i] = y; }
  return out;
}

function shapeVoice(samples, sr, opts = {}) {
  let out = samples;
  const pitch = opts.pitch || 0;
  if (pitch) {
    const f = Math.pow(2, pitch / 12);
    const n = Math.round(out.length / f);
    const pitched = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const src = i * f;
      const i0 = Math.floor(src), i1 = Math.min(i0 + 1, out.length - 1), a = src - i0;
      pitched[i] = out[i0] * (1 - a) + out[i1] * a;
    }
    out = pitched;
  }
  const lp = lowpassFilter(out, sr, opts.lowpassHz);
  if (opts.highpassHz) {
    const hpBase = lowpassFilter(out, sr, opts.highpassHz);
    for (let i = 0; i < out.length; i++) out[i] -= hpBase[i];
  }
  if (opts.brightness) {
    const detail = new Float32Array(out.length);
    for (let i = 0; i < out.length; i++) detail[i] = out[i] - lp[i];
    const g = opts.brightness;
    for (let i = 0; i < out.length; i++) out[i] += g * detail[i];
  }
  if (opts.bass) {
    for (let i = 0; i < out.length; i++) out[i] += opts.bass * lp[i];
  }
  if (opts.lowpassHz) out = lp;
  let peak = 0;
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
  if (peak > 0.999) for (let i = 0; i < out.length; i++) out[i] /= peak / 0.999;
  return out;
}

export function playAudio(result, options = {}) {
  const Ctx = options.audioContext || window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  const buf = ctx.createBuffer(1, result.samples.length, result.sampleRate);
  buf.getChannelData(0).set(result.samples);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  if (options.rate) src.playbackRate.value = options.rate;
  src.connect(ctx.destination);
  src.start();
  return src;
}


function splitStreamingText(text, maxChars) {
  const limit = maxChars || 220;
  const parts = [];
  let buf = '';
  for (let chunk of String(text).split(/(?<=[.!?…])\s+|\n+/)) {
    chunk = chunk.trim();
    if (!chunk) continue;
    if ((buf + ' ' + chunk).trim().length > limit && buf) { parts.push(buf); buf = chunk; }
    else buf = (buf + ' ' + chunk).trim();
  }
  if (buf) parts.push(buf);
  const out = [];
  for (const part of parts) {
    if (part.length <= limit) { out.push(part); continue; }
    let b = '';
    for (const s of part.split(/[,;]\s*/)) {
      if ((b + ', ' + s).trim().length > Math.max(80, limit - 60) && b) { out.push(b); b = s; }
      else b = (b + ', ' + s).trim();
    }
    if (b) out.push(b);
  }
  return out.length ? out : [String(text).trim()];
}

export class KapasTTS {
  constructor({ Voice, phonemeIdMap }) {
    this.Voice = Voice;
    this.g2p = createG2P(phonemeIdMap);
    this._cache = new Map();
  }

  static async load({ assetBase = DEFAULT_ASSET_BASE, voiceBase = DEFAULT_VOICE_BASE } = {}) {
    if (typeof document === 'undefined') throw new Error('@suarify/kapas-tts is browser-only');
    await loadScript(joinUrl(assetBase, VOICE_SCRIPT));
    const voiceFactory = window[VOICE_GLOBAL];
    if (typeof voiceFactory !== 'function')
      throw new Error('@suarify/kapas-tts: voice runtime factory missing');
    const locateFile = (name) => joinUrl(assetBase, name);
    const Voice = await voiceFactory({ locateFile });
    window.KapasVoice = Voice;
    const config = await fetch(joinUrl(voiceBase, CONFIG_FILE)).then((r) => {
      if (!r.ok) throw new Error('@suarify/kapas-tts: missing ' + CONFIG_FILE);
      return r.json();
    });
    return new KapasTTS({ Voice, phonemeIdMap: config.phoneme_id_map });
  }


  async loadVoice(key = 'kapas', { voiceBase = DEFAULT_VOICE_BASE } = {}) {
    if (this._cache.has(key)) return this._cache.get(key);
    const p = (async () => {
      const dir = (!key || key === 'kapas') ? joinUrl(voiceBase, '') : joinUrl(voiceBase, key + '/');
      const [meta, front, dec] = await Promise.all([
        fetch(joinUrl(dir, 'meta.json')).then((r) => r.json()),
        fetch(joinUrl(dir, 'front_f32.bin')).then((r) => r.arrayBuffer()),
        fetch(joinUrl(dir, 'dec_f32.bin')).then((r) => r.arrayBuffer()),
      ]);
      return { meta, front, dec };
    })();
    this._cache.set(key, p);
    p.catch(() => this._cache.delete(key));
    return p;
  }

  synthesize(text, options = {}) {
    // stream: true -> AsyncGenerator<AudioResult>; stream: false -> Promise<AudioResult>.
    if (options.stream) return this.stream(text, { ...options, stream: false });
    return this._synthesize(text, options);
  }

  async *stream(text, options = {}) {
    const { maxChunkLength = 220, ...rest } = options;
    for (const chunk of splitStreamingText(text, maxChunkLength)) {
      yield await this._synthesize(chunk, { ...rest, stream: false });
    }
  }

  async _synthesize(text, {
    voice = 'kapas', voiceBase, voiceFilesBase, lengthScale,
    preset = 'katijah', pitch, maxSeconds = DEFAULT_MAX_SECONDS,
  } = {}) {
    if (!text || !text.trim()) throw new Error('@suarify/kapas-tts: empty text');
    const bundle = await this.loadVoice(voice, { voiceBase: voiceFilesBase || voiceBase });
    const V = this.Voice;
    const ids = this.g2p.textToIds(text);
    if (ids.length <= 2) throw new Error('@suarify/kapas-tts: no phonemes produced');

    const fp = V._malloc(bundle.front.byteLength);
    V.HEAPU8.set(new Uint8Array(bundle.front), fp);
    const dp = V._malloc(bundle.dec.byteLength);
    V.HEAPU8.set(new Uint8Array(bundle.dec), dp);
    const ip = V._malloc(ids.length * 4);
    V.HEAP32.set(ids, ip >> 2);
    const sr = bundle.meta.sample_rate || SR;
    const cap = Math.floor(maxSeconds * sr);
    const outp = V._malloc(cap * 4);
    const t0 = performance.now();
    const rc = V._snt_voice_synthesize(fp, dp, ip, ids.length,
      lengthScale ?? bundle.meta.length_scale ?? 1.0, outp, cap);
    const elapsedMs = performance.now() - t0;
    [fp, dp, ip].forEach((x) => V._free(x));
    if (rc <= 0) { V._free(outp); throw new Error('@suarify/kapas-tts: synthesize rc=' + rc); }
    let samples = new Float32Array(rc);
    samples.set(V.HEAPF32.subarray(outp >> 2, (outp >> 2) + rc));
    V._free(outp);

    const style = VOICE_PRESETS[preset] || { pitch: 0 };
    samples = shapeVoice(samples, sr, { ...style, pitch: pitch ?? style.pitch });
    return { samples, sampleRate: sr, phonemeCount: ids.length, elapsedMs, preset, wav: () => pcmToWav(samples, sr) };
  }
}

export const KNOWN_VOICES = Object.entries(VOICE_PRESETS).map(([key, v]) => ({
  key, label: v.label, language: 'ms', flag: '🇲🇾',
}));

export default KapasTTS;
