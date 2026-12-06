from pathlib import Path
t = Path(__file__).resolve().parents[1].joinpath("index.html").read_text(encoding="utf-8")
i = t.find("An open-source Bahasa Melayu")
print("FOOTER:", repr(t[i:i+260]))
for key in ["id=\"panel-js\"", "id=\"panel-py\""]:
    i = t.find(key)
    print("---", key, "---")
    print(t[i:i+1100])
