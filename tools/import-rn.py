"""Build RN game geography from cached routes and public Copernicus DEM GLO-90 COGs.

Run with Python 3 and Pillow. Use --fetch to download only missing inputs.
"""
import argparse
import bisect
import json
import math
import re
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
EARTH_METERS = 6371008.8
ROUTER = "https://routing.openstreetmap.de/routed-bike/route/v1/driving/"
DEM = "https://copernicus-dem-90m.s3.amazonaws.com"
DATE = "2026-12-14"


def cached(path, url, fetch):
    if not path.exists():
        if not fetch:
            raise FileNotFoundError(f"{path} (use --fetch)")
        request = urllib.request.Request(url, headers={"User-Agent": "BrazilCyclingLegends/1.0 geography build"})
        with urllib.request.urlopen(request, timeout=35) as response:
            data = response.read()
        path.write_bytes(data)
    return path


def distance(a, b):
    lon, lat = (math.radians(y - x) for x, y in zip(a, b))
    h = math.sin(lat / 2) ** 2 + math.cos(math.radians(a[1])) * math.cos(math.radians(b[1])) * math.sin(lon / 2) ** 2
    return 2 * EARTH_METERS * math.asin(math.sqrt(h))


class Elevation:
    def __init__(self, cache, fetch):
        self.cache = cache
        self.fetch = fetch
        self.tiles = {}

    def sample(self, lon, lat):
        key = math.floor(lon), math.floor(lat)
        if key not in self.tiles:
            x, y = key
            tile = f"Copernicus_DSM_COG_30_{'S' if y < 0 else 'N'}{abs(y):02}_00_{'W' if x < 0 else 'E'}{abs(x):03}_00_DEM"
            try:
                source = cached(self.cache / f"{tile}.tif", f"{DEM}/{tile}/{tile}.tif", self.fetch)
            except urllib.error.HTTPError as error:
                if error.code != 404:
                    raise
                # Copernicus omits ocean-only tiles. Missing land must fail the build.
                if key not in {(-35, -6), (-35, -7)}:
                    raise
                self.tiles[key] = None
            else:
                image = Image.open(source)
                self.tiles[key] = image.load()
        pixels = self.tiles[key]
        if pixels is None:
            return 0
        x, y = key
        return round(max(0, pixels[min(1199, int((lon - x) * 1200)), min(1199, int((1 - (lat - y)) * 1200))]))


def inspect_route(id_, points, cache, fetch):
    stops = ";".join(",".join(map(str, p)) for p in points)
    url = f"{ROUTER}{stops}?overview=full&geometries=geojson&steps=true&alternatives=false"
    response = json.loads(cached(cache / f"{id_}.json", url, fetch).read_text())
    if response.get("code") != "Ok":
        raise ValueError((id_, response.get("code")))
    route = response["routes"][0]
    modes = sorted({step["mode"] for leg in route["legs"] for step in leg["steps"]})
    if "ferry" in modes:
        raise ValueError(f"{id_} includes ferry")
    snaps = [round(w["distance"]) for w in response["waypoints"]]
    return route["geometry"]["coordinates"], modes, snaps


def resample(points):
    cumulative = [0.]
    for a, b in zip(points, points[1:]):
        cumulative.append(cumulative[-1] + distance(a, b))

    def at(meters):
        right = min(len(points) - 1, max(1, bisect.bisect_right(cumulative, meters)))
        weight = (meters - cumulative[right - 1]) / max(.001, cumulative[right] - cumulative[right - 1])
        return [a + (b - a) * weight for a, b in zip(points[right - 1], points[right])]

    length = cumulative[-1]
    # Keep high-resolution geometry in the licensed route file. Approximate the race canvas at ~95 m.
    count = max(100, math.ceil(length / 95) + 1)
    return round(length), [at(i * length / (count - 1)) for i in range(count)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--fetch", action="store_true")
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)

    dem = Elevation(args.cache, args.fetch)
    waypoints = json.loads((ROOT / "tools/rn-waypoints.json").read_text())
    features = []
    for id_, points in waypoints.items():
        assert re.fullmatch(r"rn-0[1-7]", id_)
        geometry, modes, snaps = inspect_route(id_, points, args.cache, args.fetch)
        length, samples = resample(geometry)
        profiles = []
        for i, (lon, lat) in enumerate(samples):
            prev, next_ = samples[max(0, i - 1)], samples[min(len(samples) - 1, i + 1)]
            xscale = 111195 * math.cos(math.radians(lat))
            dx, dy = (next_[0] - prev[0]) * xscale, (next_[1] - prev[1]) * 111195
            norm = math.hypot(dx, dy) or 1
            offsets = [-1600, -900, -420, -180, -65, 0, 65, 180, 420, 900, 1600]
            strip = [dem.sample(lon-dy/norm*offset/xscale, lat+dx/norm*offset/111195) for offset in offsets]
            profiles.append([round(lon, 6), round(lat, 6), *strip])
        data = [row[7] for row in profiles]
        smoothed = [round(sum(data[max(0, i-2):i+3]) / len(data[max(0, i-2):i+3])) for i in range(len(data))]
        gain = sum(max(0, b-a) for a,b in zip(smoothed, smoothed[1:]))
        out = ROOT / f"data/rn/{id_}.json"
        out.write_text(json.dumps({"id": id_, "meters": length, "gain": gain, "samples": profiles, "offsets": offsets}, separators=(",", ":")) + "\n")
        features.append({"type": "Feature", "properties": {"id": id_, "meters": length, "routingModes": modes, "snapsMeters": snaps},
                         "geometry": {"type": "LineString", "coordinates": geometry}})
        print(id_, length, gain, len(samples), modes, snaps, flush=True)
    (ROOT / "data/rn/routes.geojson").write_text(json.dumps({"type": "FeatureCollection", "source": "© OpenStreetMap contributors, ODbL 1.0", "retrieved": DATE, "features": features}, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
