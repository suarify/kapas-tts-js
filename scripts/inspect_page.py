from pathlib import Path
t = Path(__file__).resolve().parents[1].joinpath("index.html").read_text(encoding="utf-8")
i = t.find("async function doSpeak")
print(t[i:i+1500])
print("--- select ---")
i = t.find('id="voice-select"')
print(t[i:i+800])
