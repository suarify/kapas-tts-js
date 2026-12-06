from pathlib import Path
FILES = [
    Path(__file__).resolve().parents[1] / "index.html",
    Path(r"C:\workspace\kapas-tts-gh-pages\index.html"),
]
OLD = "      var KapasG2P = window.SaanoG2P, KapasVoice = window.SaanoVoice;\n      async function initKapas() {"
NEW = "      async function initKapas() {\n        var KapasG2P = window.KapasG2P || window.SaanoG2P;\n        var KapasVoice = window.KapasVoice || window.SaanoVoice;\n        if (!KapasG2P || !KapasVoice) throw new Error('runtime scripts not loaded');"
for p in FILES:
    if not p.exists(): continue
    t = p.read_text(encoding="utf-8")
    print(p.name, "found:", OLD in t)
    t = t.replace(OLD, NEW, 1)
    p.write_text(t, encoding="utf-8")
