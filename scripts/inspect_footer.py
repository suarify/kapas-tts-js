from pathlib import Path
t = Path(__file__).resolve().parents[1].joinpath("index.html").read_text(encoding="utf-8")
for key in ['id="tts-input"', "Minimalist Bottom Footer", '<footer class="flex', "SUARIFY // EDGE"]:
    i = t.find(key)
    print("---", key, "---")
    print(t[i:i+1000])
