import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import *
import rasterio
from rasterio.warp import reproject, Resampling
from rasterio.fill import fillnodata
from PIL import Image


def warp(f, shape, step, x, z):
    with rasterio.open(f) as src:
        a = np.zeros((src.count, *shape), dtype=src.dtypes[0])
        # Explicit source window keeps reads inside the cached COG byte ranges.
        tr = pyproj.Transformer.from_crs(PROJ, src.crs, always_xy=True)
        b = tr.transform_bounds(x, -z - step * shape[0], x + step * shape[1], -z)
        win = src.window(*b)
        win = rasterio.windows.Window(
            math.floor(win.col_off) - 3,
            math.floor(win.row_off) - 3,
            math.ceil(win.width) + 6,
            math.ceil(win.height) + 6,
        ).intersection(rasterio.windows.Window(0, 0, src.width, src.height))
        reproject(
            src.read(window=win),
            a,
            src_transform=src.window_transform(win),
            src_crs=src.crs,
            dst_transform=Affine(step, 0, x, 0, -step, -z),
            dst_crs=PROJ,
            resampling=Resampling.bilinear,
            num_threads=4,
            warp_mem_limit=256,
            ERROR_THRESHOLD=0,
        )
        return a


def ortho():
    path = R / "naip.npy"
    if not path.exists():
        img = np.zeros((4, 5100, 10400), "uint8")
        files = sorted(R.glob("tx_*20240822.tif"))
        assert len(files) == 4
        for f in files:
            a = warp(f, img.shape[1:], 0.6, X, Z)
            np.copyto(img, a, where=a[3:4] > 0)
        print("blank pixels", np.sum(img[3] == 0))
        assert (img[3] == 0).mean() < 0.001
        np.save(path.with_suffix(".tmp.npy"), img)
        path.with_suffix(".tmp.npy").replace(path)
    img = np.load(path, mmap_mode="r")
    out = D / "ortho"
    out.mkdir(exist_ok=True)
    rows, cols = img.shape[1:]
    for j in range(0, rows, 1024):
        for i in range(0, cols, 1024):
            tile = Image.fromarray(img[:3, j : j + 1024, i : i + 1024].transpose(1, 2, 0))
            tile.save(out / f"{i // 1024}_{j // 1024}.jpg", quality=91, subsampling=0)
    write(
        "ortho/index",
        dict(
            x=X,
            z=Z,
            pixelSize=0.6,
            width=cols,
            height=rows,
            tileSize=1024,
            columns=11,
            rows=5,
            pattern="{column}_{row}.jpg",
            date="2024-08-22",
        ),
    )


def surfaces():
    files = sorted(R.glob("USGS*.npy"))
    assert len(files) == 15, len(files)
    shape = (DEPTH + 1, WIDTH + 1)
    coarse = (DEPTH // 2 + 1, WIDTH // 2 + 1)
    sums = np.zeros(coarse, "f8")
    counts = np.zeros(coarse, "i4")
    layers = {k: np.zeros(shape, "f4") for k in ["roof", "canopy", "water", "deck", "surface"]}
    for f in files:
        print(f.name, flush=True)
        pts = np.load(f, mmap_mode="r")
        for offset in range(0, len(pts), 2000000):
            u, v, h, c, n = pts[offset : offset + 2000000].T
            x, y = utm.transform(u.astype("f8") + 600000, v.astype("f8") + 3300000)
            x -= X
            z = -y - Z
            ok = (x >= 0) & (z >= 0) & (x <= WIDTH) & (z <= DEPTH) & (h > 145) & (h < 340)
            ground = ok & (c == 2)
            ids = np.rint(z[ground] / 2).astype("i4") * coarse[1] + np.rint(x[ground] / 2).astype("i4")
            np.add.at(sums.ravel(), ids, h[ground])
            np.add.at(counts.ravel(), ids, 1)
            ids = np.rint(z).astype("i4") * shape[1] + np.rint(x).astype("i4")
            for k, sel in [
                ("canopy", (c == 5) | (c == 4)),
                ("roof", c == 6),
                ("water", c == 9),
                ("deck", (c == 13) | (c == 17)),
                ("surface", (c == 1) | (c == 2) | (c == 10) | (c == 13) | (c == 17)),
            ]:
                good = ok & sel
                np.maximum.at(layers[k].ravel(), ids[good], h[good])
    a = (sums / np.maximum(counts, 1)).astype("f4")
    print(
        "ground void fraction",
        np.mean(counts == 0),
        "max hole radius",
        nd.distance_transform_edt(counts == 0).max() * 2,
    )
    a = fillnodata(a, (counts > 0).astype("u1"), max_search_distance=240, smoothing_iterations=12)
    assert a.min() > 145
    med = nd.median_filter(a, 3)
    a = np.where(abs(med - a) > 1, med, a)
    a = nd.gaussian_filter(a, 0.65)
    print("ground range", a.min(), a.max(), "origin", a[-Z // 2, -X // 2])
    np.save(R / "ground.npy", a)
    for k, t in layers.items():
        print(k, np.count_nonzero(t))
        np.save(R / (k + ".tmp.npy"), t)
        (R / (k + ".tmp.npy")).replace(R / (k + ".npy"))


if __name__ == "__main__":
    ortho()
    if not (R / "surface.npy").exists():
        surfaces()
