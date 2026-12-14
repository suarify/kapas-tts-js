/** Offline DPDFNet2 48k HR denoise for Kapas: 10 MB, in-browser WASM. */
import { resampleAt } from './resample.mjs'
import { fftAny, ifftAny } from './fft.mjs'

const ORT_URL = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/ort.wasm.bundle.min.mjs'
const MODEL_URL = 'https://speech-enhance.suarify.my/api/asset?name=dpdfnet2_48khz_hr.onnx'

let ready = null
let ort = null
let session = null
let meta = null

async function load() {
  if (ready) return ready
  ready = (async () => {
    ort = await import(/* @vite-ignore */ ORT_URL)
    try { ort.env.wasm.numThreads = 1; ort.env.wasm.simd = true } catch (e) {}
    const res = await fetch(MODEL_URL)
    if (!res.ok) throw new Error('dpdfnet2_48khz_hr.onnx: HTTP ' + res.status)
    const bytes = await res.arrayBuffer()
    session = await ort.InferenceSession.create(bytes, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
      logSeverityLevel: 3,
    })
    const info = session.getModelMetadata ? session.getModelMetadata() : null
    meta = (info && info.customMetadataMap) || {}
    return true
  })()
  ready.catch(() => { ready = null; session = null })
  return ready
}

function numbers(value, fallback) {
  if (!value) return fallback
  return value.split(',').map((v) => Number(v.trim()))
}

function vorbis(n) {
  const w = new Float64Array(n)
  const half = n / 2
  for (let i = 0; i < n; i++) {
    const s = Math.sin(0.5 * Math.PI * (i + 0.5) / half)
    w[i] = Math.sin(0.5 * Math.PI * s * s)
  }
  return w
}

function reflectPad(x, amount) {
  const out = new Float32Array(x.length + 2 * amount)
  out.set(x, amount)
  for (let i = 0; i < amount; i++) {
    out[amount - 1 - i] = x[i + 1] || x[i]
    out[amount + x.length + i] = x[Math.max(0, x.length - 2 - i)]
  }
  return out
}

function initState(stateSize, erb, spec) {
  const s = new Float32Array(stateSize)
  s.set(erb, 0)
  s.set(spec, erb.length)
  return s
}

async function denoise48(x48) {
  const N = Number(meta.n_fft) || 960
  const HOP = Number(meta.hop_length) || 480
  const stateSize = Number(meta.state_size) || 56436
  const erb = numbers(meta.erb_norm_init, new Array(481).fill(0))
  const specInit = numbers(meta.spec_norm_init, new Array(96).fill(0))
  const win = vorbis(Number(meta.window_length) || N)
  const padded = reflectPad(x48, N >> 1)
  const frames = Math.max(1, 1 + Math.floor((padded.length - N) / HOP))
  const acc = new Float64Array(padded.length)
  const den = new Float64Array(padded.length)
  let state = initState(stateSize, erb, specInit)

  const bins = N / 2 + 1
  const re = new Float64Array(N)
  const im = new Float64Array(N)
  const mix = new Float32Array(bins * 2)
  const fullRe = new Float64Array(N)
  const fullIm = new Float64Array(N)
  const time = new Float64Array(N)

  for (let f = 0; f < frames; f++) {
    // Long runs drift outside sherpa's numerical basin. Resetting on a
    // one-second boundary keeps the graph stable; the overlap-add seam is
    // short enough to be inaudible on speech.
    if (f % 50 === 0) state = initState(stateSize, erb, specInit)

    const off = f * HOP
    for (let k = 0; k < N; k++) {
      const v = off + k < padded.length ? padded[off + k] : 0
      re[k] = v * win[k]
      im[k] = 0
    }
    fftAny(re, im)
    for (let b = 0; b < bins; b++) {
      mix[b * 2] = re[b]
      mix[b * 2 + 1] = im[b]
    }
    const out = await session.run({
      spec: new ort.Tensor('float32', mix, [1, 1, bins, 2]),
      state_in: new ort.Tensor('float32', state, [stateSize]),
    })
    const e = out.spec_e.data
    state = out.state_out.data
    fullRe.fill(0)
    fullIm.fill(0)
    for (let b = 0; b < bins; b++) {
      fullRe[b] = e[b * 2]
      fullIm[b] = e[b * 2 + 1]
    }
    for (let k = 1; k < N / 2; k++) {
      fullRe[N - k] = fullRe[k]
      fullIm[N - k] = -fullIm[k]
    }
    time.set(fullRe)
    ifftAny(fullRe, fullIm)
    for (let k = 0; k < N; k++) {
      const at = off + k
      acc[at] += fullRe[k] * win[k]
      den[at] += win[k] * win[k]
    }
  }

  const out = new Float32Array(padded.length)
  for (let i = 0; i < out.length; i++) out[i] = acc[i] / Math.max(1e-9, den[i])
  return out.subarray(N >> 1, (N >> 1) + x48.length)
}

function p90(a) {
  const frame = 2048
  const v = []
  for (let i = 0; i + frame <= a.length; i += frame) {
    let s = 0
    for (let k = i; k < i + frame; k++) s += a[k] * a[k]
    v.push(Math.sqrt(s / frame) + 1e-12)
  }
  v.sort((x, y) => x - y)
  return v.length ? v[Math.floor(v.length * 0.9)] : 1e-9
}

/** Any rate in, same rate and length out. */
export async function denoiseOffline(x, sr) {
  await load()
  const rate = sr || 22050
  const x48 = rate === 48000 ? x : resampleAt(x, rate, 48000, 0, Math.round((x.length * 48000) / rate))
  const y = await denoise48(x48)
  const out = rate === 48000 ? y : resampleAt(y, 48000, rate, 0, Math.round((y.length * rate) / 48000))
  const fixed = new Float32Array(x.length)
  fixed.set(out.subarray(0, Math.min(out.length, fixed.length)))

  // DPDF is quieter than the input; match loudness so A/B is fair.
  const g = Math.max(0.2, Math.min(8, p90(fixed) > 1e-9 ? p90(x) / p90(fixed) : 1))
  for (let i = 0; i < fixed.length; i++) fixed[i] *= g
  return fixed
}

export function isReady() { return !!session }
