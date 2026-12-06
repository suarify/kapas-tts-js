"""Point the page at the newly supplied sprite sheet."""
import re
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[1]
src = Path(r"C:\Users\User\Downloads\unnamed (2).png")
shutil.copy(src, ROOT / "assets" / "kapas_sheet.png")

p = ROOT / "index.html"
t = p.read_text(encoding="utf-8")
print("before:", re.findall(r"background-image:\s*url\('([^']+)'\)", t)[:3])
t = re.sub(r"background-image:\s*url\('[^']*'\)", "background-image: url('assets/kapas_sheet.png')", t)
p.write_text(t, encoding="utf-8")
print("after:", re.findall(r"background-image:\s*url\('([^']+)'\)", t)[:3])
print("SHEET_W/H:", re.search(r"var SHEET_W = (\d+)", t).group(1), re.search(r"var SHEET_H = (\d+)", t).group(1))
