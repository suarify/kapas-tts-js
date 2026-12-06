"""Prepare a gh-pages worktree that mirrors the working Hugging Face Space."""
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPACE_SRC = Path(__file__).resolve().parents[1] / "hf_space"
GH = ROOT.parent / "kapas-tts-gh-pages"
GH.mkdir(exist_ok=True)

for item in SPACE_SRC.iterdir():
    if item.name == "unnamed.png":
        continue
    dest = GH / item.name
    if item.is_dir():
        shutil.copytree(item, dest, dirs_exist_ok=True)
    else:
        shutil.copy2(item, dest)

(GH / "README.md").write_text(
    "# Kapas TTS — GitHub Pages\n\n"
    "This branch mirrors the Hugging Face Space: https://huggingface.co/spaces/Suarify/kapas-tts\n\n"
    "Real in-browser Bahasa Melayu text-to-speech, 513k params, WebAssembly, no server.\n",
    encoding="utf-8",
)
print("prepared", GH, "files:", sum(1 for _ in GH.rglob('*') if _.is_file()))
