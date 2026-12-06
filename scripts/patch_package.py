import json
from pathlib import Path
p = Path(__file__).resolve().parents[1] / "package.json"
j = json.loads(p.read_text(encoding="utf-8"))
j["version"] = "0.2.0"
j["description"] = "Browser-native Bahasa Melayu TTS — one trained 513k-param voice, multiple voice styles, WebAssembly, no server."
j["homepage"] = "https://github.com/suarify/kapas-tts-js"
j["repository"]["url"] = "git+https://github.com/suarify/kapas-tts-js.git"
j["bugs"]["url"] = "https://github.com/suarify/kapas-tts-js/issues"
p.write_text(json.dumps(j, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(j["name"], j["version"])
