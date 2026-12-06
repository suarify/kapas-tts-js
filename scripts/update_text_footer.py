"""Update default transcript and footer link in both pages."""
from pathlib import Path

FILES = [
    Path(__file__).resolve().parents[1] / "index.html",
    Path(r"C:\workspace\kapas-tts-gh-pages\index.html"),
]

OLD_TEXT = "Selamat datang ke Kapas TTS oleh Suarify. Model suara ini berjalan sepenuhnya tanpa internet."
NEW_TEXT = "Selamat datang ke Kapas TTS oleh Suari-fai . Model suara ini berjalan sepenuhnya tanpa internet.saya suka nasi lemak!!!"

OLD_FOOTER = """          <p class="font-body text-body-sm text-on-surface-variant" data-design-text-token="body-sm">
            An open-source Bahasa Melayu edge voice model by Suarify • &lt; 1MB Edge AI
          </p>"""
NEW_FOOTER = """          <p class="font-body text-body-sm text-on-surface-variant" data-design-text-token="body-sm">
            An open-source Bahasa Melayu edge voice model by <a href="https://suarify.my" target="_blank" rel="noopener noreferrer" class="underline decoration-terracotta-clay/60 underline-offset-2 hover:text-terracotta-clay">Suarify</a> · &lt; 1MB Edge AI
          </p>"""

for p in FILES:
    if not p.exists():
        continue
    t = p.read_text(encoding="utf-8")
    print(p.name, "text:", OLD_TEXT in t, "footer:", OLD_FOOTER in t)
    t = t.replace(OLD_TEXT, NEW_TEXT)
    t = t.replace(OLD_FOOTER, NEW_FOOTER)
    t = t.replace("Suarify â€¢ &lt; 1MB Edge AI", '<a href="https://suarify.my" target="_blank" rel="noopener noreferrer" class="underline">Suarify</a> · &lt; 1MB Edge AI')
    p.write_text(t, encoding="utf-8")

# dogfood page on gh-pages too
d = Path(__file__).resolve().parents[1] / "dogfood.html"
if d.exists():
    t = d.read_text(encoding="utf-8")
    t = t.replace("Apa khabar? Saya dari Malaysia.", NEW_TEXT)
    d.write_text(t, encoding="utf-8")
    print("dogfood updated")
