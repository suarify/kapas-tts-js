/** Offline ModVC denoise for Kapas: 26 MB, 16 kHz complex mask, no server. */
import { resampleAt } from './resample.mjs'
import { modvcInput, modvcOutput } from './fft.mjs'

const ORT_URL = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/ort.wasm.bundle.min.mjs'
const MODEL_URL = 'https://speech-enhance.suarify.my/api/asset?name=modvc_denoiser.onnx'

let ready = null
let ort = null
let session = null

async function load() {
  if (ready) return ready
  ready = (async () => {
    ort = await import(/* @vite-ignore */ ORT_URL)
    try { ort.env.wasm.numThreads = 1; ort.env.wasm.simd = true } catch (e) {}
    const res = await fetch(MODEL_URL)
    if (!res.ok) throw new Error('modvc_denoiser.onnx: HTTP ' + res.status)
    const bytes = await res.arrayBuffer()
    session = await ort.InferenceSession.create(bytes, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
      logSeverityLevel: 3,
    })
    return true
  })()
  ready.catch(() => { ready = null; session = null })
  return ready
}

/** 48 kHz (or any rate) mono in, same rate and length out. */
export async function denoiseOffline(x, sr) {
  await load()
  const rate = sr || 22050
  const x16 = rate === 16000 ? x : resampleAt(x, rate, 16000, 0, Math.round((x.length * 16000) / rate))

  let peak = 0
  for (let i = 0; i < x16.length; i++) {
    const a = Math.abs(x16[i])
    if (a > peak) peak = a
  }
  const gain = peak > 1e-6 ? Math.min(8, 0.8 / peak) : 1
  const input = new Float32Array(x16.length)
  for (let i = 0; i < x16.length; i++) input[i] = Math.max(-1, Math.min(1, x16[i] * gain))

  const stft = modvcInput(input)
  const mask = await session.run({
    stft_in: new ort.Tensor('float32', stft.data, [1, 2, 256, stft.frames]),
  })
  const result = Object.values(mask)[0].data
  const clean16 = modvcOutput(stft.data, result, stft.frames, input.length)

  const out = rate === 16000
    ? clean16
    : resampleAt(clean16, 16000, rate, 0, Math.round((clean16.length * rate) / 16000))
  const fixed = new Float32Array(x.length)
  fixed.set(out.subarray(0, Math.min(out.length, fixed.length)))
  return fixed
}

export function isReady() { return !!session }
