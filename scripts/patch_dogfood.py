from pathlib import Path
for base in [Path(__file__).resolve().parents[1], Path(__file__).resolve().parents[1].parent / "kapas-tts-gh-pages"]:
    p = base / "dogfood.html"
    if not p.exists():
        continue
    t = p.read_text(encoding="utf-8")
    t = t.replace(
        "import { KapasTTS, playAudio } from 'https://cdn.jsdelivr.net/npm/@suarify/kapas-tts@0.1.0/dist/index.js';",
        "import { KapasTTS, playAudio } from './dist/index.js';",
    )
    t = t.replace(
        "const tts = await KapasTTS.load();".replace("const tts = await ", "KapasTTS.load().then"),
        "KapasTTS.load({ assetBase: './dist/' }).then",
    )
    t = t.replace("KapasTTS.load().then(x =>", "KapasTTS.load({ assetBase: './dist/' }).then(x =>")
    t = t.replace("const r = await tts.synthesize(text, voice === 'kamarul' ? { pitch: -4 } : {});",
                  "const r = await tts.synthesize(text, voice === 'kamarul' ? { pitch: -4, voiceFilesBase: './voice/' } : { voiceFilesBase: './voice/' });")
    p.write_text(t, encoding="utf-8")
    print("patched", p)
