"""Fetch pinned surveys, caching byte ranges in data/raw."""

import json, time, threading, re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit
import numpy as np
import requests, laspy
from laspy.copc import Bounds
import tifffile

ROOT = Path(__file__).resolve().parents[2]
R = ROOT / "data/raw"
R.mkdir(exist_ok=True, parents=True)
UA = {"User-Agent": "Geodata/1.0"}
PC = "https://planetarycomputer.microsoft.com/api/"
BBOX = "-97.963,29.874,-97.897,29.903"
# NAD83 UTM 14N. Includes terrain interpolation collar.
EXT = (600140, 3305300, 606490, 3308510)


def get(url, **kw):
    headers = {**UA, **kw.pop("extra", {})}
    for i in range(6):
        try:
            r = requests.get(url, headers=headers, timeout=100, **kw)
            if r.ok:
                return r
            print("retry", r.status_code, url.split("?")[0], flush=True)
        except requests.RequestException:
            pass
        time.sleep(2**i)
    raise RuntimeError(url.split("?")[0])


def cached(name, url, **kw):
    p = R / name
    if not p.exists():
        b = get(url, **kw).content
        if name.endswith(".json"):
            obj = json.loads(b)
            if "remark" in obj:
                raise ValueError(obj["remark"])
        p.write_bytes(b)
    return p


def assets(c):
    items = json.loads(
        cached(
            c + ".json", PC + "stac/v1/search?collections=" + c + "&bbox=" + BBOX + "&limit=100"
        ).read_bytes()
    )["features"]
    if not all(re.fullmatch(r"[A-Za-z0-9_.-]+", f["id"]) for f in items):
        raise ValueError("Invalid STAC item ID")
    return items


def osm():
    cached(
        "osm.json",
        "https://overpass-api.de/api/interpreter",
        params={"data": Path(__file__).with_name("osm.query").read_text()},
    )
    cached(
        "nbi.json",
        "https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_National_Bridge_Inventory/FeatureServer/0/query",
        params=dict(
            f="geojson",
            geometry="-97.930,29.890,-97.923,29.893",
            inSR=4326,
            outSR=4326,
            geometryType="esriGeometryEnvelope",
            spatialRel="esriSpatialRelIntersects",
            outFields="*",
        ),
    )


lock = threading.Lock()
tokens = {}


class Stream:
    def __init__(self, url):
        p = urlsplit(url)
        assert p.scheme == "https" and p.hostname in (
            "usgslidareuwest.blob.core.windows.net",
            "naipeuwest.blob.core.windows.net",
            "ai4edataeuwest.blob.core.windows.net",
        )
        if not re.fullmatch(r"[A-Za-z0-9_-]+\.(?:copc\.laz|tif)", Path(p.path).name):
            raise ValueError("Invalid asset filename")
        self.key = p.hostname.split(".")[0] + "/" + p.path.split("/")[1]
        self.url = url
        self.folder = R / Path(p.path).name
        self.folder.mkdir(exist_ok=True)
        self.pos = 0
        self.blocks = {}
        self.size = 0
        self.block(0)

    def block(self, i):
        if i not in self.blocks:
            path = self.folder / str(i)
            size = self.folder / "length"
            if not path.exists():
                with lock:
                    if self.key not in tokens:
                        tokens[self.key] = get(PC + "sas/v1/token/" + self.key).json()["token"]
                start = i * CHUNK
                r = get(
                    self.url + "?" + tokens[self.key],
                    extra={"Range": f"bytes={start}-{start + CHUNK - 1}"},
                )
                assert r.status_code == 206 and r.headers["Content-Range"].startswith(f"bytes {start}-")
                size.write_text(r.headers["Content-Range"].split("/")[-1])
                path.with_suffix(".part").write_bytes(r.content)
                path.with_suffix(".part").replace(path)
            self.size = int(size.read_text())
            self.blocks[i] = path.read_bytes()
        return self.blocks[i]

    def seek(self, n, whence=0):
        self.pos = (0, self.pos, self.size)[whence] + n
        return self.pos

    def tell(self):
        return self.pos

    def read(self, n=-1):
        end = min(self.pos + n, self.size) if n >= 0 else self.size
        out = []
        while self.pos < end:
            i, b = divmod(self.pos, CHUNK)
            x = self.block(i)[b : b + end - self.pos]
            assert x
            self.pos += len(x)
            out.append(x)
        return b"".join(out)

    def close(self):
        pass


CHUNK = 4 * 1024**2


def lidar(f):
    fn = R / (f["id"] + ".npy")
    if fn.exists():
        return
    s = Stream(f["assets"]["data"]["href"])
    with laspy.CopcReader(s) as reader:
        points = reader.query(Bounds(np.array(EXT[:2]), np.array(EXT[2:])))
        a = np.empty((len(points), 5), "f4")
        for i, col in enumerate(
            [points.x, points.y, points.z, points.classification, points.number_of_returns]
        ):
            a[:, i] = np.asarray(col) - [600000, 3300000, 0, 0, 0][i]
        print(f["id"], len(points), np.unique(a[:, 3], return_counts=True), flush=True)
        np.save(fn.with_suffix(".tmp.npy"), a)
        fn.with_suffix(".tmp.npy").replace(fn)


def raster(f):
    url = f["assets"].get("image", f["assets"].get("data"))["href"]
    target = R / (f["id"] + ".tif")
    if target.exists():
        return
    s = Stream(url)
    with tifffile.TiffFile(s) as tif:
        p = tif.pages[0]
        print(f["id"], p.shape, p.tilewidth, p.tilelength, p.is_tiled, flush=True)
        from affine import Affine

        a = ~Affine(*f["properties"]["proj:transform"][:6])
        bounds = EXT if "image" in f["assets"] else (-98.001, 29.837, -97.856, 29.94)
        i, j = a * bounds[:2]
        k, l = a * bounds[2:]
        tw = p.tilewidth or p.imagewidth
        th = p.tilelength or p.rowsperstrip
        nx = (p.imagewidth + tw - 1) // tw
        blocks = set()
        for n, (start, size) in enumerate(zip(p.dataoffsets, p.databytecounts)):
            y, x = divmod(n, nx)
            if x * tw > k + 5 or (x + 1) * tw < i - 5 or y * th > j + 5 or (y + 1) * th < l - 5:
                continue
            blocks.update(range(start // CHUNK, (start + size - 1) // CHUNK + 1))
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(s.block, sorted(blocks)))
    with target.with_suffix(".tmp").open("wb") as out:
        out.truncate(s.size)
        for i, b in s.blocks.items():
            out.seek(i * CHUNK)
            out.write(b)
    target.with_suffix(".tmp").replace(target)
    print(target.name, "ready", flush=True)


if __name__ == "__main__":
    with ThreadPoolExecutor(10) as pool:
        jobs = [pool.submit(osm)]
        jobs += [pool.submit(raster, f) for f in assets("naip") if f["id"].endswith("20240822")]
        jobs += [pool.submit(raster, f) for f in assets("3dep-seamless") if f["id"].endswith("-13")]
        jobs += [
            pool.submit(lidar, f) for f in assets("3dep-lidar-copc") if "Central_B1_2017" in f["id"]
        ]
        for j in jobs:
            j.result()
