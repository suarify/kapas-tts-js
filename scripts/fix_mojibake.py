from pathlib import Path
FILES = [
    Path(__file__).resolve().parents[1] / "index.html",
    Path(r"C:\workspace\kapas-tts-gh-pages\index.html"),
]
for p in FILES:
    if not p.exists(): continue
    t = p.read_text(encoding="utf-8")
    # JS snippet: use full URL so it works in a browser module directly
    t = t.replace("&#39;@suarify/kapas-tts@0.2.3&#39;",
                  "&#39;https://cdn.jsdelivr.net/npm/@suarify/kapas-tts@0.2.3/dist/index.js&#39;")
    # U+FFFD came from the original mojibake bullet; render as a proper middle dot
    t = t.replace("\ufffd", "·")
    p.write_text(t, encoding="utf-8")
    print(p.name, "cdn:", "cdn.jsdelivr.net/npm" in t, "bad:", "\ufffd" in t)
