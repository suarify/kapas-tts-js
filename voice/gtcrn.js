/**
 * Kapas GTCRN denoiser (0.5 MB, 16 kHz, streaming frame by frame).
 *
 * Loads on page load next to the TTS WASM, then cleans each streamed PCM
 * chunk before it is scheduled for playback, so the voice is less fuzzy.
 *
 * Requires ONNX Runtime Web from a CDN on first use only, then it is cached.
 * The model is trained at 16 kHz, so 22.05 kHz TTS audio is resampled to 16 kHz
 * and back. Kapas output has almost no energy above 8 kHz, so that round trip
 * loses nothing audible.
 */
(function () {
  'use strict'

  var ORT_URL = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/ort.wasm.bundle.min.mjs'
  var MODEL_URL = 'voice/gtcrn.onnx'
  var N = 512
  var HOP = 256
  var HALF = N >> 1

  var session = null
  var ort = null
  var loading = null

  /* ---------------------------------------------------------------- FFT --- */
  function fft(re, im) {
    var n = re.length
    for (var i = 1, j = 0; i < n; i++) {
      var bit = n >> 1
      for (; j & bit; bit >>= 1) j ^= bit
      j ^= bit
      if (i < j) {
        var tr = re[i]; re[i] = re[j]; re[j] = tr
        var ti = im[i]; im[i] = im[j]; im[j] = ti
      }
    }
    for (var len = 2; len <= n; len <<= 1) {
      var ang = (-2 * Math.PI) / len
      var wr = Math.cos(ang)
      var wi = Math.sin(ang)
      var h = len >> 1
      for (var s = 0; s < n; s += len) {
        var cr = 1
        var ci = 0
        for (var k = 0; k < h; k++) {
          var ar = re[s + k]
          var ai = im[s + k]
          var br = re[s + k + h] * cr - im[s + k + h] * ci
          var bi = re[s + k + h] * ci + im[s + k + h] * cr
          re[s + k] = ar + br
          im[s + k] = ai + bi
          re[s + k + h] = ar - br
          im[s + k + h] = ai - bi
          var nr = cr * wr - ci * wi
          ci = cr * wi + ci * wr
          cr = nr
        }
      }
    }
  }

  function ifft(re, im) {
    for (var i = 0; i < re.length; i++) im[i] = -im[i]
    fft(re, im)
    var n = re.length
    for (var j = 0; j < n; j++) { re[j] /= n; im[j] = -im[j] / n }
  }

  /* ------------------------------------------------------------ resample --- */
  var HALF_TAPS = 16
  function kernel(x, fc) {
    if (Math.abs(x) >= HALF_TAPS) return 0
    var w = 0.42 + 0.5 * Math.cos((Math.PI * x) / HALF_TAPS) + 0.08 * Math.cos((2 * Math.PI * x) / HALF_TAPS)
    var t = Math.PI * fc * x
    return fc * (t === 0 ? 1 : Math.sin(t) / t) * w
  }

  function resample(src, from, to) {
    var count = Math.round((src.length * to) / from)
    var out = new Float32Array(count)
    var step = from / to
    var fc = Math.min(1, to / from) * 0.97
    for (var i = 0; i < count; i++) {
      var p = i * step
      var lo = Math.max(0, Math.floor(p) - HALF_TAPS + 1)
      var hi = Math.min(src.length - 1, Math.floor(p) + HALF_TAPS)
      var acc = 0
      for (var n = lo; n <= hi; n++) acc += src[n] * kernel(p - n, fc)
      out[i] = acc
    }
    return out
  }

  /* --------------------------------------------------------------- model --- */
  var win = new Float32Array(N)
  for (var w = 0; w < N; w++) win[w] = Math.sqrt(0.5 - 0.5 * Math.cos((2 * Math.PI * w) / N))

  function init() {
    if (loading) return loading
    loading = (async function () {
      ort = await import(ORT_URL)
      try { ort.env.wasm.numThreads = 1; ort.env.wasm.simd = true } catch (e) {}
      var res = await fetch(MODEL_URL)
      if (!res.ok) throw new Error('gtcrn.onnx: HTTP ' + res.status)
      var bytes = await res.arrayBuffer()
      session = await ort.InferenceSession.create(bytes, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all',
        logSeverityLevel: 3,
      })
      return true
    })()
    loading.catch(function () { loading = null; session = null })
    return loading
  }

  function isReady() { return !!session }

  async function denoise16(x16) {
    var padded = new Float32Array(x16.length + N)
    padded.set(x16, HALF)
    var frames = Math.max(1, 1 + Math.floor((padded.length - N) / HOP))
    var acc = new Float64Array(x16.length + N)
    var norm = new Float64Array(x16.length + N)
    var conv = new Float32Array(2 * 1 * 16 * 16 * 33)
    var tra = new Float32Array(2 * 3 * 1 * 1 * 16)
    var inter = new Float32Array(2 * 1 * 33 * 16)

    var re = new Float64Array(N)
    var im = new Float64Array(N)
    var mix = new Float32Array(257 * 2)
    var fullRe = new Float64Array(N)
    var fullIm = new Float64Array(N)

    for (var f = 0; f < frames; f++) {
      var off = f * HOP
      for (var k = 0; k < N; k++) {
        var v = off + k < padded.length ? padded[off + k] : 0
        re[k] = v * win[k]
        im[k] = 0
      }
      fft(re, im)
      for (var b = 0; b < 257; b++) {
        mix[b * 2] = re[b]
        mix[b * 2 + 1] = im[b]
      }

      var out = await session.run({
        mix: new ort.Tensor('float32', mix, [1, 257, 1, 2]),
        conv_cache: new ort.Tensor('float32', conv, [2, 1, 16, 16, 33]),
        tra_cache: new ort.Tensor('float32', tra, [2, 3, 1, 1, 16]),
        inter_cache: new ort.Tensor('float32', inter, [2, 1, 33, 16]),
      })
      conv = out.conv_cache_out.data
      tra = out.tra_cache_out.data
      inter = out.inter_cache_out.data
      var enh = out.enh.data

      for (var b2 = 0; b2 < 257; b2++) {
        fullRe[b2] = enh[b2 * 2]
        fullIm[b2] = enh[b2 * 2 + 1]
      }
      for (var m = 1; m < 256; m++) {
        fullRe[N - m] = fullRe[m]
        fullIm[N - m] = -fullIm[m]
      }
      ifft(fullRe, fullIm)
      for (var t = 0; t < N; t++) {
        var at = off + t
        acc[at] += fullRe[t] * win[t]
        norm[at] += win[t] * win[t]
      }
    }

    var y = new Float32Array(x16.length)
    for (var i = 0; i < x16.length; i++) y[i] = acc[i + HALF] / Math.max(1e-6, norm[i + HALF])
    return y
  }

  function rmsOf(a) {
    var s = 0
    for (var i = 0; i < a.length; i++) s += a[i] * a[i]
    return Math.sqrt(s / Math.max(1, a.length))
  }

  async function process(pcm, sr) {
    if (!session || !pcm || !pcm.length) {
      console.info('[denoise] skipped, model not ready', pcm ? pcm.length : 0)
      return pcm
    }
    var sourceRate = sr || 22050
    var t0 = performance.now()
    var x16 = sourceRate === 16000 ? pcm : resample(pcm, sourceRate, 16000)
    var y16 = await denoise16(x16)
    var out = sourceRate === 16000 ? y16 : resample(y16, 16000, sourceRate)
    if (out.length !== pcm.length) {
      var fixed = new Float32Array(pcm.length)
      fixed.set(out.subarray(0, Math.min(out.length, pcm.length)))
      out = fixed
    }
    var ms = Math.round(performance.now() - t0)
    var rin = rmsOf(pcm)
    var rout = rmsOf(out)
    console.info('[denoise]', sourceRate + ' Hz', pcm.length + ' samples', ms + ' ms',
      'rms ' + rin.toFixed(4) + ' -> ' + rout.toFixed(4),
      'ratio ' + (rout / (rin + 1e-12)).toFixed(2),
      'level ' + (20 * Math.log10((rout + 1e-12) / (rin + 1e-12))).toFixed(1) + ' dB')
    window.__denoiseLog = window.__denoiseLog || []
    window.__denoiseLog.push({ sr: sourceRate, samples: pcm.length, ms: ms, rmsIn: rin, rmsOut: rout })
    return out
  }

  window.KapasDenoise = { init: init, process: process, isReady: isReady }
})()
