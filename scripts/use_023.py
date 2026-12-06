from pathlib import Path
root = Path(__file__).resolve().parents[1]
for f in [root / "dogfood.html", root / "index.html", root / "README.md",
          Path(r"C:\workspace\kapas-tts-gh-pages\index.html")]:
    if f.exists():
        t = f.read_text(encoding="utf-8")
        n = t.replace("0.2.1", "0.2.3").replace("0.2.2", "0.2.3")
        f.write_text(n, encoding="utf-8")
        print(f.name, "changed:", n != t)
