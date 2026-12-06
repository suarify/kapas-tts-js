from pathlib import Path
p = Path(__file__).resolve().parents[1] / "src" / "index.js"
t = p.read_text(encoding="utf-8")
OLD = "      const dir = joinUrl(voiceBase, key + '/');"
NEW = "      const dir = (!key || key === 'kapas') ? joinUrl(voiceBase, '') : joinUrl(voiceBase, key + '/');"
print("found:", OLD in t)
p.write_text(t.replace(OLD, NEW), encoding="utf-8")
