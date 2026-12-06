"""Dogfood page: use published npm package 0.2.0 and the voice palette."""
from pathlib import Path
p = Path(__file__).resolve().parents[1] / "dogfood.html"
t = p.read_text(encoding="utf-8")
t = t.replace(
    "import { KapasTTS, playAudio } from './dist/index.js';",
    "import { KapasTTS, playAudio, VOICE_PRESETS } from 'https://cdn.jsdelivr.net/npm/@suarify/kapas-tts@0.2.0/dist/index.js';",
)
t = t.replace(
    "<select id=\"voice\"><option value=\"katijah\">Katijah</option><option value=\"kamarul\">Kamarul (lower)</option></select>",
    "<select id=\"voice\"><option value=\"katijah\">Katijah</option><option value=\"kamarul\">Kamarul</option><option value=\"aina\">Aina</option><option value=\"hakim\">Hakim</option><option value=\"manja\">Manja</option><option value=\"radio\">Radio</option></select>",
)
t = t.replace(
    "KapasTTS.load({ assetBase: './dist/' }).then",
    "KapasTTS.load({ assetBase: 'https://cdn.jsdelivr.net/npm/@suarify/kapas-tts@0.2.0/dist/' }).then",
)
t = t.replace(
    "const r = await tts.synthesize(text, voice === 'kamarul' ? { pitch: -4, voiceFilesBase: './voice/' } : { voiceFilesBase: './voice/' });",
    "const r = await tts.synthesize(text, { preset: voice, voiceFilesBase: 'https://cdn.jsdelivr.net/npm/@suarify/kapas-tts@0.2.0/voice/' });",
)
t = t.replace("Ka<span", "Ka<span")
p.write_text(t, encoding="utf-8")
print("dogfood updated")
