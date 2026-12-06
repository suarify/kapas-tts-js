from pathlib import Path
t = Path(__file__).resolve().parents[1].joinpath("index.html").read_text(encoding="utf-8")
i = t.find("id=\"panel-js\"")
print(t[i:i+1500])
