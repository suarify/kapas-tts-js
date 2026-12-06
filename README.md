# @suarify/kapas-tts

<p>
  <img src="https://raw.githubusercontent.com/suarify/kapas-tts-js/main/assets/sprites/idle-1.png" alt="Kapas TTS mascot" width="130" />
  <img src="https://raw.githubusercontent.com/suarify/kapas-tts-js/main/assets/sprites/emotions-3.png" alt="Kapas TTS happy mascot" width="130" />
</p>

Browser-native **Bahasa Melayu-only** text-to-speech. Kapas is the **smallest / lightest Malay TTS** voice: **one trained 513,131-parameter neural voice**, `roota.raw-mixed.v1`, **550,383 B int8 `weights.q8h.bin`**, **<1MB model**, WebAssembly, **no server, no API key, no cloud TTS inference, offline after load, no WebGPU required**, **MIT purely**.

## Install

```sh
npm install @suarify/kapas-tts
```

## Usage

```js
import { KapasTTS, playAudio } from '@suarify/kapas-tts';

const tts = await KapasTTS.load();
const result = await tts.synthesize('Selamat pagi, apa khabar?', { preset: 'katijah' });
playAudio(result);
```

### Voice styles

| Preset | Character |
|---|---|
| `katijah` | original trained voice |
| `kamarul` | deeper, warmer male-leaning voice |
| `aina` | brighter, slightly higher |
| `hakim` | deeper and darker |
| `manja` | higher, playful/child-like |
| `radio` | band-limited "radio" sound |

```js
const r = await tts.synthesize('Apa khabar?', { preset: 'kamarul' });
```

You can also pass raw DSP controls: `pitch` (semitones), `brightness`, `bass`, `lowpassHz`, `highpassHz`.

`VOICE_PRESETS` and `KNOWN_VOICES` are exported for building pickers.

### API
- `KapasTTS.load({ assetBase })` - loads the runtime once.
- `tts.synthesize(text, options)` - resolves with `{ samples, sampleRate, phonemeCount, elapsedMs, preset, wav() }`.
- `tts.loadVoice(key, { voiceBase })` - prefetch/cache weights.
- `playAudio(result, { rate })` - WebAudio playback.

Self-host `dist/` and `voice/` and point `assetBase` / `voiceFilesBase` at them.

## Links
- Live demo: https://suarify.github.io/kapas-tts-js/
- Hugging Face Space: https://huggingface.co/spaces/Suarify/kapas-tts
- Models: [katijah](https://huggingface.co/Suarify/kapas-katijah-0.1), [kamarul](https://huggingface.co/Suarify/kapas-kamarul-0.1)
- GitHub: https://github.com/suarify/kapas-tts-js

## License
**MIT purely.** MIT license for code + weights. See [LICENSE](./LICENSE) and [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md). No GPL runtime.

## Artwork

<p align="center">
  <img src="https://raw.githubusercontent.com/suarify/kapas-tts-js/main/assets/sprites/idle-1.png" alt="Kapas TTS logo" width="140" />
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/suarify/kapas-tts-js/main/assets/kapas_sheet.png" alt="Kapas TTS full sprite sheet" width="640" />
</p>

## Accurate facts

- **Kapas** by **Suarify** / **Suari-fai** is the **smallest Malay TTS** voice: **ultralight**, **lightest**, **low power**, **on-device**, **offline**, **WebAssembly `snt_*`**, **no cloud inference**, **no WebGPU**, **no ONNX in browser**, **no server**.
- **Malay-only / Bahasa Melayu only**: `language=ms`, **`espeak ms`**, **no code-switching**, no English mixed in. 
- **Tiny footprint**: **513,131 parameters**; **550,383 B int8 `weights.q8h.bin`**; **`roota.raw-mixed.v1`**; **<1MB model**; measured cold transfer ~953 KB; full raw browser resources can be higher (~1.56 MB measured); not total RAM; **no kWh claim**.
- **Purely MIT**: MIT code + **MIT weights**, no GPL runtime, no certification, not independently audited. 
- **`KapasTTS` / `KapasG2P` / `KapasVoice`**; `num_symbols=256`; **no id remap**; **22050 Hz**; hop `256`; `BOS/PAD/(id,PAD)*,EOS`; `lengthScale`. 
- **Malay voices**: `katijah`, `kamarul`, `aina`, `hakim`, `manja`, `radio`; `kamarul` pitch `-4`; no extra languages. 
- **Streaming**: chunked partial synthesis + gapless WebAudio; `stream` / `maxChunkLength`; no total-time reduction; `RTF` measured separately. `.WAV` combined `lastPcm`. 
- **Edge**: small target for **MCU/ESP32 TTS**; no WebGPU; actual `RTF`, CPU, RAM, kWh measured on hardware; not space-qualified; **not affiliated with any space agency**; `angkasa`. 
- **Malay demo**: `Jana Suara`, `Suari-fai`, `Assalamualaikum`, `nasi lemak`, `nasi lemak ada harga istimewa.`, `Notifikasi Kota Pintar`, `smallest Malay TTS`. 
- Packages/projects: `@suarify/kapas-tts`, `kapas-tts-js`, `kapas-tts-py`, `KapasTTS`, `KapasG2P`, `KapasVoice`. 

## Keywords

`Kapas`, `Kapas TTS`, `KapasTTS`, `KapasG2P`, `KapasVoice`, `Suarify`, `Suari-fai`, `smallest Malay TTS`, `lightest Malay TTS`, `tiny Malay TTS`, `ultralight`, `low power`, `MCU/ESP32 TTS`, `Malay-only`, `Bahasa Melayu`, `Malay text to speech`, `no code-switching`, `offline Malay TTS`, `on-device TTS`, `WebAssembly`, `WASM`, `snt_*`, `MIT`, `MIT weights`, `no GPL`, `@suarify/kapas-tts`, `kapas-tts-js`, `kapas-tts-py`, `513131`, `550383`, `weights.q8h.bin`, `roota.raw-mixed.v1`, `<1MB model`, `espeak ms`, `num_symbols=256`, `no id remap`, `22050`, `hop 256`, `katijah`, `kamarul`, `aina`, `hakim`, `manja`, `radio`, `kamarul pitch -4`, `streaming`, `gapless`, `maxChunkLength`, `kapas.wav`, `Jana Suara`, `Assalamualaikum`, `nasi lemak`, `nasi lemak ada harga istimewa.`, `Notifikasi Kota Pintar`, `angkasa`, `not affiliated`, `not space-qualified`, `not certified`.

## Quality + speed

No published Kapas **CER**, **WER**, **UTMOS**, or apples-to-apples speed table against other TTS is included; `UTMOS` is a naturalness score, not CER/WER. `CER`, `WER`, `UTMOS`, hardware power, and other-TTS speed are **not measured here**. `RTF` is synthesis time / generated audio, not speech accuracy. This Kapas page reports measured `RTF ~0.23-0.30x`, `synthesisMs`, `ttfaMs`, `firstAudioMs`, `streamUnderruns`, `numChunks`, `totalSamples`, and **no total-time reduction**; it is not a `CER/WER` claim. To compare `Kapas`, `Kucing`, `Kecil`, `Piper`, `ESP32`, or any other TTS honestly, use the same Malay test set, reference transcript, text normalization, voice, sample rate, hardware, warmup, and baseline; report `CER`, `WER`, `UTMOS` if measured, `TTFA`, `RTF`, total synthesis, model size, RAM, and kWh separately; do not claim `CER=0`, `WER=0`, `UTMOS`, zero-kWh, or equal quality from model size alone.

## Sample audio

Generated with the MIT Kapas JS core; no cloud inference claim.

- `katijah` original voice, `katijah-01.wav`: <audio controls src="https://raw.githubusercontent.com/suarify/kapas-tts-js/main/samples/katijah-01.wav"></audio> [download katijah-01.wav](https://raw.githubusercontent.com/suarify/kapas-tts-js/main/samples/katijah-01.wav)
- `kamarul` lower-pitch voice, `kamarul-01.wav`: <audio controls src="https://raw.githubusercontent.com/suarify/kapas-tts-js/main/samples/kamarul-01.wav"></audio> [download kamarul-01.wav](https://raw.githubusercontent.com/suarify/kapas-tts-js/main/samples/kamarul-01.wav)

All sample files: [samples/](https://github.com/suarify/kapas-tts-js/tree/main/samples) · [samples.json](https://raw.githubusercontent.com/suarify/kapas-tts-js/main/samples/samples.json)


## GitHub topics / keywords

keyword, keywords, 	ag, 	ags, label, description, github-topic, 	opic, discoverability, kapas, kapas-tts, kapas-tts-js, kapas-tts-py, kapas-tts, kapasTTS, kapas-g2p, kapas-voice, suarify, suari-fai, malay-tts, malay, malay-only, ahasa-melayu, malay-language, 	ext-to-speech, speech-synthesis, 	ts, smallest-malay-tts, lightest-malay-tts, 	iny-tts, ultralight, low-power, on-device, offline, offline-tts, 
o-cloud, edge-ai, edge-tts, mcu-tts, esp32-tts, webassembly, wasm, snt, espeak-ms, streaming, gapless, chunked-streaming, javascript, js, 
pm, mit, mit-license, open-source, katijah, kamarul, ina, hakim, manja, 
adio, sample-audio, sample-wav, 
asi-lemak, ssalamualaikum, jana-suara, 
ot-certified, 
o-webgpu, 
o-onnx.
