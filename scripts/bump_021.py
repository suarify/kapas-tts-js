import json
from pathlib import Path
root = Path(__file__).resolve().parents[1]

# package version
p = root / "package.json"
j = json.loads(p.read_text(encoding="utf-8"))
j["version"] = "0.2.1"
p.write_text(json.dumps(j, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

# all 0.2.0 references in published docs/pages -> 0.2.1
for f in [root / "README.md", root / "dogfood.html", root / "index.html",
          Path(r"C:\workspace\kapas-tts-gh-pages\index.html")]:
    if f.exists():
        t = f.read_text(encoding="utf-8").replace("0.2.0", "0.2.1")
        f.write_text(t, encoding="utf-8")
print("bumped to 0.2.1")
