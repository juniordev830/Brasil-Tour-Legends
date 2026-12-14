"""Sample Mapzen Terrain Tiles around national stage anchors, producing compact local elevation grids."""
import concurrent.futures
import hashlib
import io
import json
import math
import sys
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ZOOM = 11
SIZE = (2 ** ZOOM) * 256
OFFSETS = [-1600, -900, -420, -180, -65, 0, 65, 180, 420, 900, 1600]
CACHE = Path(sys.argv[1])
CACHE.mkdir(parents=True, exist_ok=True)


def pixel(lon, lat):
    return (int((lon + 180) / 360 * SIZE),
            int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * SIZE))


def download(tile):
    x, y = tile
    path = CACHE / f"{x}-{y}.png"
    if not path.exists():
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{x}/{y}.png"
        error = None
        for _ in range(3):
            try:
                with urllib.request.urlopen(url, timeout=12) as response:
                    data = response.read()
                Image.open(io.BytesIO(data)).verify()
                path.write_bytes(data)
                break
            except (OSError, ValueError) as exc:
                error = exc
        else:
            raise RuntimeError(f"Tile unavailable: {x}/{y}") from error
    return tile, Image.open(path).convert("RGB").load()


def main():
    raw = (ROOT / "data/atlas-data.mjs").read_text()
    stages = json.loads(raw.split("export const stages = ", 1)[1].split(";\n", 1)[0])
    locations = {}
    tiles = set()
    for id_, uf, _, (_, lon, lat), (_, east, north), *_ in stages:
        if uf == "RN":
            continue
        direction = int.from_bytes(hashlib.sha256(id_.encode()).digest()[:2]) / 65536 * math.tau
        if abs(east - lon) + abs(north - lat) > .001:
            direction = math.atan2(north - lat, (east - lon) * math.cos(math.radians(lat)))
        dx, dy = math.cos(direction), math.sin(direction)
        xscale = 111195 * math.cos(math.radians(lat))
        grid = []
        for i in range(39):
            forward = (i - 19) * 90
            row = [pixel(lon + (dx * forward - dy * across) / xscale,
                         lat + (dy * forward + dx * across) / 111195) for across in OFFSETS]
            grid.append(row)
            tiles.update((x // 256, y // 256) for x, y in row)
        locations[id_] = grid
    print(f"{len(locations)} areas, {len(tiles)} tiles", flush=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as executor:
        rasters = dict(executor.map(download, sorted(tiles)))

    def elevation(x, y):
        r, g, b = rasters[(x // 256, y // 256)][x % 256, y % 256]
        return round(r * 256 + g + b / 256 - 32768)

    profiles = {id_: [[elevation(x, y) for x, y in row] for row in grid] for id_, grid in locations.items()}
    folder = ROOT / "data/national"
    folder.mkdir(exist_ok=True)
    for uf in {id_[:2] for id_ in profiles}:
        by_uf = {k: v for k, v in profiles.items() if k.startswith(uf + "-")}
        (folder / f"{uf}.json").write_text(json.dumps(by_uf, separators=(",", ":")) + "\n")
    print(f"{len(profiles)} elevation grids written")


if __name__ == "__main__":
    main()
