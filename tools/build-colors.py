"""Extract non-water landscape color references from the NASA Earth Observatory atlas crop."""
import json
import statistics
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
data = (ROOT / "data/atlas-data.mjs").read_text().split("export const stages = ")[1].split(";\n")[0]
atlas = Image.open(ROOT / "assets/brasil-satelite.webp").convert("RGB")
width, height = atlas.size
colors = {}
for id_, _, _, (_, lon, lat), *_ in json.loads(data):
    x, y = int((lon + 74) / 41 * width), int((6 - lat) / 41 * height)
    pixels = [atlas.getpixel((px, py)) for px in range(max(0, x-3), min(width, x+4))
              for py in range(max(0, y-3), min(height, y+4))]
    land = [p for p in pixels if p[1] > p[2] * 1.14 and p[1] >= 12]
    if land:
        values = [min(255, round(statistics.median(channel) * 1.46 + 24)) for channel in zip(*land)]
        colors[id_] = "#" + "".join(f"{v:02x}" for v in values)
(ROOT / "data/colors.mjs").write_text("export const colors = " + json.dumps(colors, separators=(",", ":")) + ";\n")
