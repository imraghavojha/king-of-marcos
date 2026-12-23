from pathlib import Path
import json, math, re
import numpy as np
import pyproj
import shapely as s
from scipy import ndimage as nd
from affine import Affine
from rasterio.features import rasterize

ROOT = Path(__file__).resolve().parents[2]
R = ROOT / "data/raw"
D = ROOT / "data/geo"
D.mkdir(exist_ok=True, parents=True)
PROJ = "+proj=tmerc +lat_0=29.8893 +lon_0=-97.9389 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +units=m"
ll = pyproj.Transformer.from_crs(4326, PROJ, always_xy=True)
utm = pyproj.Transformer.from_crs(26914, PROJ, always_xy=True)
W, S, E, N = -97.962, 29.875, -97.898, 29.902
X, Z = -2250, -1440
WIDTH, DEPTH = 6240, 3060
A = s.box(X, Z, X + WIDTH, Z + DEPTH)


def project(g):
    return s.transform(g, lambda x, y: (lambda u, v: (u, -v))(*ll.transform(x, y)), interleaved=False)


AOI = project(s.box(W, S, E, N))


def write(name, data):
    (D / (name + ".json")).write_text(
        json.dumps(
            data, separators=(",", ":"), allow_nan=False, ensure_ascii=False, default=lambda n: n.item()
        )
        + "\n"
    )


def read(name):
    return json.loads((D / (name + ".json")).read_bytes())


def q(x):
    return round(float(x), 2)


def coords(g):
    return np.round(s.get_coordinates(g), 2).tolist()


def rings(g):
    return [coords(r)[:-1] for r in [g.exterior, *g.interiors]]


def pieces(g, kind="Polygon"):
    if g.is_empty:
        return
    if g.geom_type == kind:
        yield g
    elif hasattr(g, "geoms"):
        for h in g.geoms:
            yield from pieces(h, kind)


def clean(g):
    return s.set_precision(s.make_valid(g), 0.01)


def sample(a, x, z, step=2):
    return nd.map_coordinates(
        a, [(np.atleast_1d(z) - Z) / step, (np.atleast_1d(x) - X) / step], order=1, mode="nearest"
    )


def mask(polys, step=1):
    return rasterize(
        ((g, 1) for g in polys),
        out_shape=(DEPTH // step + 1, WIDTH // step + 1),
        transform=Affine(step, 0, X - step / 2, 0, step, Z - step / 2),
        dtype="uint8",
    ).astype(bool)


def number(v, default=0):
    m = re.search(r"\d+(?:\.\d+)?", str(v))
    return float(m[0]) * (0.3048 if re.search("ft|feet|'", str(v)) else 1) if m else default


def dem():
    return np.fromfile(D / "terrain.bin", "<i2").reshape(DEPTH // 2 + 1, -1) * 0.01
