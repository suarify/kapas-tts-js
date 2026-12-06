# @suarify/kapas-tts

<p>
  <img src="https://raw.githubusercontent.com/suarify/kapas-tts-js/main/assets/sprites/idle-1.png" alt="Kapas TTS mascot" width="130" />
  <img src="https://raw.githubusercontent.com/suarify/kapas-tts-js/main/assets/sprites/emotions-3.png" alt="Kapas TTS happy mascot" width="130" />
</p>

Browser-native Bahasa Melayu text-to-speech. One trained 513k-parameter neural voice, a palette of voice styles, WebAssembly, **no server and no API key**.

**Keywords:** ultralight Malay TTS, smallest Malay TTS model, 513K parameter TTS, 0.5M voice model, WASM/WebAssembly TTS, on-device speech synthesis, offline TTS, low-power edge AI, ONNX-distilled teacher weights, microcontroller/ESP32 TTS, space-inspired TTS. Kapas runs on CPU WASM; **WebGPU is not required**.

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


### Streaming

```js
// stream: true flag -> async iterator of AudioResult chunks
for await (const chunk of await tts.synthesize(text, { stream: true, preset: 'kamarul' })) {
  playAudio(chunk); // schedule/play each chunk as it arrives
}

// Or call stream() directly:
for await (const chunk of tts.stream(text, { preset: 'kamarul', maxChunkLength: 220 })) {
  // ...
}
```

Chunked streaming starts the first sentence/comma chunk early; each WASM call is still synchronous per chunk.

### API
- `KapasTTS.load({ assetBase })` — loads the runtime once.
- `tts.synthesize(text, options)` — resolves with `{ samples, sampleRate, phonemeCount, elapsedMs, preset, wav() }`.
- `tts.loadVoice(key, { voiceBase })` — prefetch/cache weights.
- `playAudio(result, { rate })` — WebAudio playback.

Self-host `dist/` and `voice/` and point `assetBase` / `voiceFilesBase` at them.

## Links
- Live demo: https://suarify.github.io/kapas-tts-js/
- Hugging Face Space: https://huggingface.co/spaces/Suarify/kapas-tts
- Models: [katijah](https://huggingface.co/Suarify/kapas-katijah-0.1), [kamarul](https://huggingface.co/Suarify/kapas-kamarul-0.1)
- GitHub: https://github.com/suarify/kapas-tts-js

## License
MIT. See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for bundled runtime notices.

## Artwork

<p align="center">
  <img src="https://raw.githubusercontent.com/suarify/kapas-tts-js/main/assets/sprites/idle-1.png" alt="Kapas TTS logo" width="140" />
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/suarify/kapas-tts-js/main/assets/kapas_sheet.png" alt="Kapas TTS full sprite sheet" width="640" />
</p>
